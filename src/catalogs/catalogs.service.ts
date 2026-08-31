import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import {
  idsAfterRemoval,
  primaryAndExtras,
  unifiedCatalogIds,
} from '../common/utils/ordered-relations';
import { Product } from '../products/entities/product.entity';
import { Category } from '../categories/entities/category.entity';
import {
  buildPaginatedMeta,
  PaginatedMeta,
} from '../common/dto/pagination-query.dto';
import { BusinessException } from '../common/errors/business.exception';
import { ErrorCodes } from '../common/errors/error-codes';
import { slugify } from '../common/utils/slugify';
import { Catalog } from './entities/catalog.entity';
import { CreateCatalogDto } from './dto/create-catalog.dto';
import { UpdateCatalogDto } from './dto/update-catalog.dto';
import { CatalogResponseDto } from './dto/catalog-response.dto';

@Injectable()
export class CatalogsService {
  constructor(
    @InjectRepository(Catalog)
    private readonly catalogs: Repository<Catalog>,
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
    private readonly dataSource: DataSource,
  ) {}

  async findAllPublic(
    page: number,
    limit: number,
    categoryId?: number,
    search?: string,
    sortBy: 'name' | 'createdAt' = 'name',
    sortDir: 'asc' | 'desc' = 'asc',
  ): Promise<{ data: CatalogResponseDto[]; meta: PaginatedMeta }> {
    const qb = this.catalogs
      .createQueryBuilder('c')
      .leftJoinAndSelect('c.category', 'category')
      .leftJoinAndSelect('c.extraCategories', 'extra')
      .loadRelationCountAndMap('c.productsCount', 'c.products')
      .orderBy(`c.${sortBy}`, sortDir === 'desc' ? 'DESC' : 'ASC')
      .addOrderBy('c.id', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    if (categoryId) {
      // Principal O adicional vía catalog_categories
      qb.andWhere(
        `(c.category_id = :categoryId OR EXISTS (
          SELECT 1 FROM catalog_categories cc
          WHERE cc.catalog_id = c.id AND cc.category_id = :categoryId
        ))`,
        { categoryId },
      );
    }
    if (search?.trim()) {
      qb.andWhere('(c.name ILIKE :search OR c.description ILIKE :search)', {
        search: `%${search.trim()}%`,
      });
    }

    const [rows, total] = await qb.getManyAndCount();
    return {
      data: rows.map((row) =>
        CatalogResponseDto.fromEntity(
          row,
          (row as Catalog & { productsCount?: number }).productsCount,
        ),
      ),
      meta: buildPaginatedMeta(page, limit, total),
    };
  }

  async findBySlug(slug: string): Promise<CatalogResponseDto> {
    const catalog = await this.catalogs.findOne({
      where: { slug },
      relations: { category: true, extraCategories: true },
    });
    if (!catalog) {
      throw new BusinessException(
        ErrorCodes.CATALOG_NOT_FOUND,
        'Catálogo no encontrado',
        HttpStatus.NOT_FOUND,
      );
    }
    return CatalogResponseDto.fromEntity(catalog);
  }

  async findIdBySlug(slug: string): Promise<number | null> {
    const catalog = await this.catalogs.findOne({
      where: { slug },
      select: ['id'],
    });
    return catalog?.id ?? null;
  }

  async create(dto: CreateCatalogDto): Promise<CatalogResponseDto> {
    const categoryId = dto.categoryId ?? null;
    if (categoryId !== null) {
      await this.ensureCategoryExists(categoryId);
    }
    const slug = dto.slug?.trim() || slugify(dto.name);
    await this.ensureSlugAvailable(slug);

    const catalog = this.catalogs.create({
      categoryId,
      name: dto.name,
      slug,
      description: dto.description ?? null,
      imageUrl: dto.imageUrl ?? null,
      showCoverImage: dto.showCoverImage !== false,
      pdfUrl: dto.pdfUrl ?? null,
      pdfButtonLabel: dto.pdfButtonLabel?.trim() || 'Descargar PDF',
    });
    const saved = await this.catalogs.save(catalog);

    if (dto.extraCategoryIds !== undefined) {
      await this.syncExtraCategories(saved, dto.extraCategoryIds);
    }

    return this.findByIdAdmin(saved.id);
  }

  async update(id: number, dto: UpdateCatalogDto): Promise<CatalogResponseDto> {
    const catalog = await this.findEntityById(id);

    if (dto.categoryId !== undefined && dto.categoryId !== catalog.categoryId) {
      if (dto.categoryId !== null) {
        await this.ensureCategoryExists(dto.categoryId);
      }
      catalog.categoryId = dto.categoryId;
    }
    if (dto.slug !== undefined && dto.slug !== catalog.slug) {
      await this.ensureSlugAvailable(dto.slug, id);
      catalog.slug = dto.slug;
    }
    if (dto.name !== undefined) catalog.name = dto.name;
    if (dto.description !== undefined)
      catalog.description = dto.description ?? null;
    if (dto.imageUrl !== undefined) catalog.imageUrl = dto.imageUrl ?? null;
    if (dto.showCoverImage !== undefined)
      catalog.showCoverImage = dto.showCoverImage;
    if (dto.pdfUrl !== undefined) catalog.pdfUrl = dto.pdfUrl ?? null;
    if (dto.pdfButtonLabel !== undefined) {
      catalog.pdfButtonLabel =
        dto.pdfButtonLabel?.trim() || 'Descargar PDF';
    }

    await this.catalogs.save(catalog);

    if (dto.extraCategoryIds !== undefined) {
      await this.syncExtraCategories(catalog, dto.extraCategoryIds);
    }

    return this.findByIdAdmin(id);
  }

  async remove(id: number): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const catalog = await manager.findOne(Catalog, { where: { id } });
      if (!catalog) {
        throw new BusinessException(
          ErrorCodes.CATALOG_NOT_FOUND,
          'Catálogo no encontrado',
          HttpStatus.NOT_FOUND,
        );
      }

      const mnRows: Array<{ product_id: number }> = await manager.query(
        `SELECT DISTINCT product_id FROM product_catalogs WHERE catalog_id = $1`,
        [id],
      );
      const primaryProducts = await manager.find(Product, {
        where: { catalogId: id },
        select: ['id'],
      });
      const productIds = [
        ...new Set([
          ...mnRows.map((r) => r.product_id),
          ...primaryProducts.map((p) => p.id),
        ]),
      ];

      for (const productId of productIds) {
        const product = await manager.findOne(Product, {
          where: { id: productId },
          relations: { catalogs: true },
        });
        if (!product) continue;

        const without = idsAfterRemoval(unifiedCatalogIds(product), id);
        const { primaryId } = primaryAndExtras(without);
        product.catalogId = primaryId;

        await manager.query(
          `DELETE FROM product_catalogs WHERE product_id = $1`,
          [productId],
        );
        for (const catalogId of without) {
          await manager.query(
            `INSERT INTO product_catalogs (product_id, catalog_id) VALUES ($1, $2)
             ON CONFLICT DO NOTHING`,
            [productId, catalogId],
          );
        }
        await manager.save(product);
      }

      await manager.delete(Catalog, id);
    });
  }

  private async findByIdAdmin(id: number): Promise<CatalogResponseDto> {
    const catalog = await this.catalogs.findOne({
      where: { id },
      relations: { category: true, extraCategories: true },
    });
    if (!catalog) {
      throw new BusinessException(
        ErrorCodes.CATALOG_NOT_FOUND,
        'Catálogo no encontrado',
        HttpStatus.NOT_FOUND,
      );
    }
    return CatalogResponseDto.fromEntity(catalog);
  }

  private async findEntityById(id: number): Promise<Catalog> {
    const catalog = await this.catalogs.findOne({
      where: { id },
      relations: { category: true, extraCategories: true },
    });
    if (!catalog) {
      throw new BusinessException(
        ErrorCodes.CATALOG_NOT_FOUND,
        'Catálogo no encontrado',
        HttpStatus.NOT_FOUND,
      );
    }
    return catalog;
  }

  private async syncExtraCategories(
    catalog: Catalog,
    rawIds: number[],
  ): Promise<void> {
    const uniqueIds = [...new Set(rawIds)].filter(
      (id) => id !== catalog.categoryId,
    );
    if (uniqueIds.length === 0) {
      catalog.extraCategories = [];
      await this.catalogs.save(catalog);
      return;
    }

    const found = await this.categories.findBy({ id: In(uniqueIds) });
    if (found.length !== uniqueIds.length) {
      throw new BusinessException(
        ErrorCodes.CATEGORY_NOT_FOUND,
        'Una o más categorías adicionales no existen',
        HttpStatus.NOT_FOUND,
      );
    }
    catalog.extraCategories = found;
    await this.catalogs.save(catalog);
  }

  private async ensureCategoryExists(categoryId: number): Promise<void> {
    const exists = await this.categories.existsBy({ id: categoryId });
    if (!exists) {
      throw new BusinessException(
        ErrorCodes.CATEGORY_NOT_FOUND,
        'Categoría no encontrada',
        HttpStatus.NOT_FOUND,
      );
    }
  }

  private async ensureSlugAvailable(
    slug: string,
    excludeId?: number,
  ): Promise<void> {
    const existing = await this.catalogs.findOne({ where: { slug } });
    if (existing && existing.id !== excludeId) {
      throw new BusinessException(
        ErrorCodes.SLUG_TAKEN,
        'El slug ya está en uso',
        HttpStatus.CONFLICT,
      );
    }
  }
}
