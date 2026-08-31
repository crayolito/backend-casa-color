import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  idsAfterRemoval,
  primaryAndExtras,
  unifiedCategoryIds,
} from '../common/utils/ordered-relations';
import {
  buildPaginatedMeta,
  PaginatedMeta,
} from '../common/dto/pagination-query.dto';
import { BusinessException } from '../common/errors/business.exception';
import { ErrorCodes } from '../common/errors/error-codes';
import { slugify } from '../common/utils/slugify';
import { Catalog } from '../catalogs/entities/catalog.entity';
import { Product } from '../products/entities/product.entity';
import { Category } from './entities/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { CategoryResponseDto } from './dto/category-response.dto';
import {
  CategoryCatalogRefDto,
  CategoryDetailDto,
} from './dto/category-detail.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
    @InjectRepository(Catalog)
    private readonly catalogs: Repository<Catalog>,
    @InjectRepository(Product)
    private readonly products: Repository<Product>,
  ) {}

  async findAllPublic(
    page: number,
    limit: number,
    search?: string,
    sortBy: 'name' | 'createdAt' = 'name',
    sortDir: 'asc' | 'desc' = 'asc',
  ): Promise<{ data: CategoryResponseDto[]; meta: PaginatedMeta }> {
    const qb = this.categories
      .createQueryBuilder('c')
      .loadRelationCountAndMap('c.catalogsCount', 'c.catalogs')
      .orderBy(`c.${sortBy}`, sortDir === 'desc' ? 'DESC' : 'ASC')
      .addOrderBy('c.id', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    if (search?.trim()) {
      qb.andWhere('(c.name ILIKE :search OR c.description ILIKE :search)', {
        search: `%${search.trim()}%`,
      });
    }

    const [rows, total] = await qb.getManyAndCount();
    return {
      data: rows.map((row) =>
        CategoryResponseDto.fromEntity(
          row,
          (row as Category & { catalogsCount?: number }).catalogsCount,
        ),
      ),
      meta: buildPaginatedMeta(page, limit, total),
    };
  }

  async findBySlug(slug: string): Promise<CategoryResponseDto> {
    const category = await this.categories.findOne({ where: { slug } });
    if (!category) {
      throw new BusinessException(
        ErrorCodes.CATEGORY_NOT_FOUND,
        'Categoría no encontrada',
        HttpStatus.NOT_FOUND,
      );
    }
    return CategoryResponseDto.fromEntity(category);
  }

  async findIdBySlug(slug: string): Promise<number | null> {
    const category = await this.categories.findOne({
      where: { slug },
      select: ['id'],
    });
    return category?.id ?? null;
  }

  /**
   * Detalle público: categoría + catálogos (principal o extra) + productos activos.
   */
  async findBySlugWithCatalogs(slug: string): Promise<CategoryDetailDto> {
    const category = await this.categories.findOne({ where: { slug } });
    if (!category) {
      throw new BusinessException(
        ErrorCodes.CATEGORY_NOT_FOUND,
        'Categoría no encontrada',
        HttpStatus.NOT_FOUND,
      );
    }
    const byCategory = await this.getCatalogTreesForCategoryIds([category.id]);
    const catalogs = byCategory.get(category.id) ?? [];
    return CategoryDetailDto.fromEntityWithCatalogs(
      category,
      catalogs,
      catalogs.length,
    );
  }

  /**
   * Árbol catálogos→productos por categoría (principal o extra M:N).
   * Usado por el home y por el detalle público de categoría.
   */
  async getCatalogTreesForCategoryIds(
    categoryIds: number[],
  ): Promise<Map<number, CategoryCatalogRefDto[]>> {
    const result = new Map<number, CategoryCatalogRefDto[]>();
    if (categoryIds.length === 0) {
      return result;
    }

    const catalogs = await this.catalogs
      .createQueryBuilder('c')
      .leftJoinAndSelect('c.extraCategories', 'extra')
      .where('c.categoryId IN (:...ids)', { ids: categoryIds })
      .orWhere('extra.id IN (:...ids)', { ids: categoryIds })
      .orderBy('c.name', 'ASC')
      .addOrderBy('c.id', 'ASC')
      .getMany();

    const catalogIds = [...new Set(catalogs.map((c) => c.id))];
    const productsByCatalog = new Map<
      number,
      Array<{ id: number; title: string; slug: string }>
    >();

    if (catalogIds.length > 0) {
      // Solo id/title/slug + catalogId (sin entidades hijas ni joinAndSelect).
      const mnRows: Array<{
        id: number;
        title: string;
        slug: string;
        catalogId: number;
      }> = await this.products
        .createQueryBuilder('p')
        .innerJoin('p.catalogs', 'pc')
        .select('p.id', 'id')
        .addSelect('p.title', 'title')
        .addSelect('p.slug', 'slug')
        .addSelect('pc.id', 'catalogId')
        .where('pc.id IN (:...catalogIds)', { catalogIds })
        .andWhere('p.isActive = :active', { active: true })
        .orderBy('p.displayOrder', 'ASC')
        .addOrderBy('p.id', 'ASC')
        .getRawMany();

      for (const row of mnRows) {
        if (!catalogIds.includes(row.catalogId)) continue;
        const list = productsByCatalog.get(row.catalogId) ?? [];
        if (!list.some((x) => x.id === row.id)) {
          list.push({ id: row.id, title: row.title, slug: row.slug });
        }
        productsByCatalog.set(row.catalogId, list);
      }

      const primaryProducts = await this.products.find({
        where: { catalogId: In(catalogIds), isActive: true },
        select: ['id', 'title', 'slug', 'displayOrder', 'catalogId'],
        order: { displayOrder: 'ASC', id: 'ASC' },
      });
      for (const p of primaryProducts) {
        if (p.catalogId === null) continue;
        const list = productsByCatalog.get(p.catalogId) ?? [];
        if (!list.some((x) => x.id === p.id)) {
          list.push({ id: p.id, title: p.title, slug: p.slug });
        }
        productsByCatalog.set(p.catalogId, list);
      }
    }

    for (const categoryId of categoryIds) {
      const catCatalogs = catalogs.filter(
        (c) =>
          c.categoryId === categoryId ||
          (c.extraCategories ?? []).some((e) => e.id === categoryId),
      );
      result.set(
        categoryId,
        catCatalogs.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          imageUrl: c.imageUrl ?? null,
          products: productsByCatalog.get(c.id) ?? [],
        })),
      );
    }

    return result;
  }

  async findByIds(ids: number[]): Promise<Category[]> {
    if (ids.length === 0) {
      return [];
    }
    return this.categories.find({ where: { id: In(ids) } });
  }

  async create(dto: CreateCategoryDto): Promise<CategoryResponseDto> {
    const slug = dto.slug?.trim() || slugify(dto.name);
    await this.ensureSlugAvailable(slug);

    const category = this.categories.create({
      name: dto.name,
      slug,
      description: dto.description ?? null,
      description2: dto.description2 ?? null,
      coverImageUrl: dto.coverImageUrl ?? null,
      cardImageUrl: dto.cardImageUrl ?? null,
      showCoverImage: dto.showCoverImage !== false,
    });
    const saved = await this.categories.save(category);
    return CategoryResponseDto.fromEntity(saved);
  }

  async update(
    id: number,
    dto: UpdateCategoryDto,
  ): Promise<CategoryResponseDto> {
    const category = await this.findEntityById(id);

    if (dto.slug !== undefined && dto.slug !== category.slug) {
      await this.ensureSlugAvailable(dto.slug, id);
      category.slug = dto.slug;
    }
    if (dto.name !== undefined) category.name = dto.name;
    if (dto.description !== undefined)
      category.description = dto.description ?? null;
    if (dto.description2 !== undefined)
      category.description2 = dto.description2 ?? null;
    if (dto.coverImageUrl !== undefined)
      category.coverImageUrl = dto.coverImageUrl ?? null;
    if (dto.cardImageUrl !== undefined)
      category.cardImageUrl = dto.cardImageUrl ?? null;
    if (dto.showCoverImage !== undefined)
      category.showCoverImage = dto.showCoverImage;

    const saved = await this.categories.save(category);
    return CategoryResponseDto.fromEntity(saved);
  }

  async remove(id: number): Promise<void> {
    await this.categories.manager.transaction(async (manager) => {
      const category = await manager.findOne(Category, { where: { id } });
      if (!category) {
        throw new BusinessException(
          ErrorCodes.CATEGORY_NOT_FOUND,
          'Categoría no encontrada',
          HttpStatus.NOT_FOUND,
        );
      }

      const linkedCatalogs = await manager
        .createQueryBuilder(Catalog, 'c')
        .leftJoinAndSelect('c.extraCategories', 'extra')
        .where('c.categoryId = :id', { id })
        .orWhere('extra.id = :id', { id })
        .getMany();

      for (const catalog of linkedCatalogs) {
        const without = idsAfterRemoval(unifiedCategoryIds(catalog), id);
        const { primaryId, extraIds } = primaryAndExtras(without);
        catalog.categoryId = primaryId;
        if (extraIds.length === 0) {
          catalog.extraCategories = [];
        } else {
          const found = await manager.find(Category, {
            where: { id: In(extraIds) },
          });
          catalog.extraCategories = extraIds
            .map((cid) => found.find((c) => c.id === cid))
            .filter((c): c is Category => c != null);
        }
        await manager.save(catalog);
      }

      await manager.delete(Category, id);
    });
  }

  private async findEntityById(id: number): Promise<Category> {
    const category = await this.categories.findOne({ where: { id } });
    if (!category) {
      throw new BusinessException(
        ErrorCodes.CATEGORY_NOT_FOUND,
        'Categoría no encontrada',
        HttpStatus.NOT_FOUND,
      );
    }
    return category;
  }

  private async ensureSlugAvailable(
    slug: string,
    excludeId?: number,
  ): Promise<void> {
    const existing = await this.categories.findOne({ where: { slug } });
    if (existing && existing.id !== excludeId) {
      throw new BusinessException(
        ErrorCodes.SLUG_TAKEN,
        'El slug ya está en uso',
        HttpStatus.CONFLICT,
      );
    }
  }
}
