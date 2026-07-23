import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { Catalog } from '../catalogs/entities/catalog.entity';
import {
  buildPaginatedMeta,
  PaginatedMeta,
} from '../common/dto/pagination-query.dto';
import { BusinessException } from '../common/errors/business.exception';
import { ErrorCodes } from '../common/errors/error-codes';
import { slugify } from '../common/utils/slugify';
import {
  ColorInputDto,
  CreateProductDto,
  FinishInputDto,
  ImageInputDto,
  PresentationInputDto,
  SectionInputDto,
} from './dto/create-product.dto';
import { ProductResponseDto } from './dto/product-response.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductColor } from './entities/product-color.entity';
import { ProductFinish } from './entities/product-finish.entity';
import { ProductImage } from './entities/product-image.entity';
import { ProductPresentation } from './entities/product-presentation.entity';
import { ProductSection } from './entities/product-section.entity';
import { Product } from './entities/product.entity';

const PRODUCT_RELATIONS = [
  'presentations',
  'finishes',
  'colors',
  'sections',
  'images',
  'catalogs',
  'catalogs.category',
  'catalog',
  'catalog.category',
] as const;

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly products: Repository<Product>,
    @InjectRepository(Catalog)
    private readonly catalogs: Repository<Catalog>,
    private readonly dataSource: DataSource,
  ) {}

  async findAllPublic(
    page: number,
    limit: number,
    catalogId?: number,
    categoryId?: number,
    search?: string,
  ): Promise<{ data: ProductResponseDto[]; meta: PaginatedMeta }> {
    return this.findAll(page, limit, catalogId, categoryId, search, false, true);
  }

  async findAllAdmin(
    page: number,
    limit: number,
    catalogId?: number,
    categoryId?: number,
    search?: string,
    isActive?: boolean,
  ): Promise<{ data: ProductResponseDto[]; meta: PaginatedMeta }> {
    return this.findAll(
      page,
      limit,
      catalogId,
      categoryId,
      search,
      true,
      isActive,
    );
  }

  private async findAll(
    page: number,
    limit: number,
    catalogId: number | undefined,
    categoryId: number | undefined,
    search: string | undefined,
    includeInactive: boolean,
    isActiveFilter?: boolean,
  ): Promise<{ data: ProductResponseDto[]; meta: PaginatedMeta }> {
    const qb = this.products
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.presentations', 'presentations')
      .leftJoinAndSelect('p.finishes', 'finishes')
      .leftJoinAndSelect('p.colors', 'colors')
      .leftJoinAndSelect('p.sections', 'sections')
      .leftJoinAndSelect('p.images', 'images')
      .leftJoinAndSelect('p.catalogs', 'catalogs')
      .leftJoinAndSelect('catalogs.category', 'catalogCategory')
      .leftJoinAndSelect('p.catalog', 'primaryCatalog')
      .leftJoinAndSelect('primaryCatalog.category', 'primaryCategory')
      .orderBy('p.displayOrder', 'ASC')
      .addOrderBy('p.id', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    if (!includeInactive) {
      qb.where('p.isActive = :active', { active: true });
    } else if (isActiveFilter === true || isActiveFilter === false) {
      qb.where('p.isActive = :active', { active: isActiveFilter });
    }

    if (catalogId) {
      qb.andWhere(
        `EXISTS (
          SELECT 1 FROM product_catalogs pc
          WHERE pc.product_id = p.id AND pc.catalog_id = :catalogId
        )`,
        { catalogId },
      );
    }
    if (categoryId) {
      qb.andWhere(
        `(EXISTS (
          SELECT 1 FROM product_catalogs pc
          INNER JOIN catalogs c ON c.id = pc.catalog_id
          WHERE pc.product_id = p.id AND c.category_id = :categoryId
        ) OR EXISTS (
          SELECT 1 FROM product_catalogs pc
          INNER JOIN catalog_categories cc ON cc.catalog_id = pc.catalog_id
          WHERE pc.product_id = p.id AND cc.category_id = :categoryId
        ) OR EXISTS (
          SELECT 1 FROM catalogs c
          WHERE c.id = p.catalog_id AND c.category_id = :categoryId
        ) OR EXISTS (
          SELECT 1 FROM catalog_categories cc
          WHERE cc.catalog_id = p.catalog_id AND cc.category_id = :categoryId
        ))`,
        { categoryId },
      );
    }
    if (search?.trim()) {
      qb.andWhere('p.title ILIKE :search', {
        search: `%${search.trim()}%`,
      });
    }

    const [rows, total] = await qb.getManyAndCount();
    return {
      data: rows.map(ProductResponseDto.fromEntity),
      meta: buildPaginatedMeta(page, limit, total),
    };
  }

  async findBySlug(slug: string): Promise<ProductResponseDto> {
    const product = await this.products.findOne({
      where: { slug, isActive: true },
      relations: [...PRODUCT_RELATIONS],
    });
    if (!product) {
      throw new BusinessException(
        ErrorCodes.PRODUCT_NOT_FOUND,
        'Producto no encontrado',
        HttpStatus.NOT_FOUND,
      );
    }
    return ProductResponseDto.fromEntity(product);
  }

  async create(dto: CreateProductDto): Promise<ProductResponseDto> {
    const catalogIds = this.resolveCatalogIds(dto);
    await this.ensureCatalogsExist(catalogIds);
    const slug = dto.slug?.trim() || slugify(dto.title);
    await this.ensureSlugAvailable(slug);

    const savedId = await this.dataSource.transaction(async (manager) => {
      const product = manager.create(Product, {
        catalogId: catalogIds[0],
        title: dto.title,
        slug,
        description: dto.description ?? null,
        mainImageUrl: dto.mainImageUrl ?? null,
        technicalSheetUrl: dto.technicalSheetUrl ?? null,
        isActive: dto.isActive ?? true,
        displayOrder: dto.displayOrder ?? 0,
      });
      const saved = await manager.save(product);
      await this.replaceCatalogs(manager, saved.id, catalogIds);
      await this.replaceChildren(manager, saved.id, dto);
      return saved.id;
    });

    return this.findByIdAdmin(savedId);
  }

  async update(id: number, dto: UpdateProductDto): Promise<ProductResponseDto> {
    await this.dataSource.transaction(async (manager) => {
      const product = await manager.findOne(Product, { where: { id } });
      if (!product) {
        throw new BusinessException(
          ErrorCodes.PRODUCT_NOT_FOUND,
          'Producto no encontrado',
          HttpStatus.NOT_FOUND,
        );
      }

      if (dto.catalogIds !== undefined || dto.catalogId !== undefined) {
        const catalogIds = this.resolveCatalogIds(dto as CreateProductDto);
        await this.ensureCatalogsExist(catalogIds);
        product.catalogId = catalogIds[0];
        await manager.save(product);
        await this.replaceCatalogs(manager, id, catalogIds);
      }

      if (dto.slug !== undefined && dto.slug !== product.slug) {
        await this.ensureSlugAvailable(dto.slug, id);
        product.slug = dto.slug;
      }
      if (dto.title !== undefined) product.title = dto.title;
      if (dto.description !== undefined)
        product.description = dto.description ?? null;
      if (dto.mainImageUrl !== undefined)
        product.mainImageUrl = dto.mainImageUrl ?? null;
      if (dto.technicalSheetUrl !== undefined)
        product.technicalSheetUrl = dto.technicalSheetUrl ?? null;
      if (dto.isActive !== undefined) product.isActive = dto.isActive;
      if (dto.displayOrder !== undefined)
        product.displayOrder = dto.displayOrder;

      await manager.save(product);

      const touchesChildren =
        dto.presentations !== undefined ||
        dto.finishes !== undefined ||
        dto.colors !== undefined ||
        dto.sections !== undefined ||
        dto.images !== undefined;

      if (touchesChildren) {
        await this.replaceChildren(manager, id, {
          presentations: dto.presentations,
          finishes: dto.finishes,
          colors: dto.colors,
          sections: dto.sections,
          images: dto.images,
        });
      }
    });

    return this.findByIdAdmin(id);
  }

  async remove(id: number): Promise<void> {
    const product = await this.products.findOne({ where: { id } });
    if (!product) {
      throw new BusinessException(
        ErrorCodes.PRODUCT_NOT_FOUND,
        'Producto no encontrado',
        HttpStatus.NOT_FOUND,
      );
    }
    await this.products.remove(product);
  }

  async findByIdAdmin(id: number): Promise<ProductResponseDto> {
    const product = await this.products.findOne({
      where: { id },
      relations: [...PRODUCT_RELATIONS],
    });
    if (!product) {
      throw new BusinessException(
        ErrorCodes.PRODUCT_NOT_FOUND,
        'Producto no encontrado',
        HttpStatus.NOT_FOUND,
      );
    }
    return ProductResponseDto.fromEntity(product);
  }

  private resolveCatalogIds(dto: {
    catalogIds?: number[];
    catalogId?: number;
  }): number[] {
    const fromArray = (dto.catalogIds ?? [])
      .map(Number)
      .filter((id) => Number.isFinite(id) && id >= 1);
    const unique = [...new Set(fromArray)];
    if (unique.length > 0) return unique;
    if (dto.catalogId && dto.catalogId >= 1) return [dto.catalogId];
    throw new BusinessException(
      ErrorCodes.CATALOG_REQUIRED,
      'Al menos un catálogo es requerido',
      HttpStatus.BAD_REQUEST,
    );
  }

  private async ensureCatalogsExist(catalogIds: number[]): Promise<void> {
    const found = await this.catalogs.findBy({ id: In(catalogIds) });
    if (found.length !== catalogIds.length) {
      throw new BusinessException(
        ErrorCodes.CATALOG_NOT_FOUND,
        'Uno o más catálogos no existen',
        HttpStatus.NOT_FOUND,
      );
    }
  }

  private async replaceCatalogs(
    manager: EntityManager,
    productId: number,
    catalogIds: number[],
  ): Promise<void> {
    await manager.query(`DELETE FROM product_catalogs WHERE product_id = $1`, [
      productId,
    ]);
    for (const catalogId of catalogIds) {
      await manager.query(
        `INSERT INTO product_catalogs (product_id, catalog_id) VALUES ($1, $2)
         ON CONFLICT DO NOTHING`,
        [productId, catalogId],
      );
    }
  }

  private async replaceChildren(
    manager: EntityManager,
    productId: number,
    input: {
      presentations?: PresentationInputDto[];
      finishes?: FinishInputDto[];
      colors?: ColorInputDto[];
      sections?: SectionInputDto[];
      images?: ImageInputDto[];
    },
  ): Promise<void> {
    if (input.presentations !== undefined) {
      await manager.delete(ProductPresentation, { productId });
      if (input.presentations.length > 0) {
        await manager.save(
          ProductPresentation,
          input.presentations.map((p, index) =>
            manager.create(ProductPresentation, {
              productId,
              value: p.value,
              displayOrder: p.displayOrder ?? index,
            }),
          ),
        );
      }
    }

    if (input.finishes !== undefined) {
      await manager.delete(ProductFinish, { productId });
      if (input.finishes.length > 0) {
        await manager.save(
          ProductFinish,
          input.finishes.map((f, index) =>
            manager.create(ProductFinish, {
              productId,
              name: f.name,
              imageUrl: f.imageUrl ?? null,
              displayOrder: f.displayOrder ?? index,
            }),
          ),
        );
      }
    }

    if (input.colors !== undefined) {
      await manager.delete(ProductColor, { productId });
      if (input.colors.length > 0) {
        await manager.save(
          ProductColor,
          input.colors.map((c, index) =>
            manager.create(ProductColor, {
              productId,
              name: c.name,
              hexCode: c.hexCode ?? null,
              imageUrl: c.imageUrl ?? null,
              displayOrder: c.displayOrder ?? index,
            }),
          ),
        );
      }
    }

    if (input.sections !== undefined) {
      await manager.delete(ProductSection, { productId });
      if (input.sections.length > 0) {
        await manager.save(
          ProductSection,
          input.sections.map((s, index) =>
            manager.create(ProductSection, {
              productId,
              title: s.title,
              icon: s.icon ?? null,
              titleColor: s.titleColor?.trim() || null,
              content: s.content ?? '',
              displayOrder: s.displayOrder ?? index,
            }),
          ),
        );
      }
    }

    if (input.images !== undefined) {
      await manager.delete(ProductImage, { productId });
      if (input.images.length > 0) {
        const hasMain = input.images.some((i) => i.isMain);
        await manager.save(
          ProductImage,
          input.images.map((i, index) =>
            manager.create(ProductImage, {
              productId,
              url: i.url,
              publicId: i.publicId,
              isMain: hasMain ? !!i.isMain : index === 0,
              displayOrder: i.displayOrder ?? index,
            }),
          ),
        );
      }
    }
  }

  private async ensureSlugAvailable(
    slug: string,
    excludeId?: number,
  ): Promise<void> {
    const existing = await this.products.findOne({ where: { slug } });
    if (existing && existing.id !== excludeId) {
      throw new BusinessException(
        ErrorCodes.SLUG_TAKEN,
        'El slug ya está en uso',
        HttpStatus.CONFLICT,
      );
    }
  }
}
