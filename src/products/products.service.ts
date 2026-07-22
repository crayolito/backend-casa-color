import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Catalog } from '../catalogs/entities/catalog.entity';
import {
  buildPaginatedMeta,
  PaginatedMeta,
} from '../common/dto/pagination-query.dto';
import { slugify } from '../common/utils/slugify';
import {
  ColorInputDto,
  CreateProductDto,
  FinishInputDto,
  ImageInputDto,
  PresentationInputDto,
  SectionBlockDto,
  SectionInputDto,
} from './dto/create-product.dto';
import { ProductResponseDto } from './dto/product-response.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductColor } from './entities/product-color.entity';
import { ProductFinish } from './entities/product-finish.entity';
import { ProductImage } from './entities/product-image.entity';
import { ProductPresentation } from './entities/product-presentation.entity';
import { ProductSection, SectionBlock } from './entities/product-section.entity';
import { Product } from './entities/product.entity';

const PRODUCT_RELATIONS = [
  'presentations',
  'finishes',
  'colors',
  'sections',
  'images',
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
    const qb = this.products
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.presentations', 'presentations')
      .leftJoinAndSelect('p.finishes', 'finishes')
      .leftJoinAndSelect('p.colors', 'colors')
      .leftJoinAndSelect('p.sections', 'sections')
      .leftJoinAndSelect('p.images', 'images')
      .where('p.is_active = :active', { active: true })
      .orderBy('p.display_order', 'ASC')
      .addOrderBy('p.id', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    if (catalogId) {
      qb.andWhere('p.catalog_id = :catalogId', { catalogId });
    }
    if (categoryId) {
      qb.innerJoin(
        'catalogs',
        'c',
        'c.id = p.catalog_id AND c.category_id = :categoryId',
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
      throw new NotFoundException({
        error: 'PRODUCT_NOT_FOUND',
        message: 'Product not found',
      });
    }
    return ProductResponseDto.fromEntity(product);
  }

  async create(dto: CreateProductDto): Promise<ProductResponseDto> {
    await this.ensureCatalogExists(dto.catalogId);
    const slug = dto.slug?.trim() || slugify(dto.title);
    await this.ensureSlugAvailable(slug);

    const savedId = await this.dataSource.transaction(async (manager) => {
      const product = manager.create(Product, {
        catalogId: dto.catalogId,
        title: dto.title,
        slug,
        description: dto.description ?? null,
        mainImageUrl: dto.mainImageUrl ?? null,
        technicalSheetUrl: dto.technicalSheetUrl ?? null,
        isActive: dto.isActive ?? true,
        displayOrder: dto.displayOrder ?? 0,
      });
      const saved = await manager.save(product);
      await this.replaceChildren(manager, saved.id, dto);
      return saved.id;
    });

    return this.findByIdAdmin(savedId);
  }

  async update(id: number, dto: UpdateProductDto): Promise<ProductResponseDto> {
    await this.dataSource.transaction(async (manager) => {
      const product = await manager.findOne(Product, { where: { id } });
      if (!product) {
        throw new NotFoundException({
          error: 'PRODUCT_NOT_FOUND',
          message: 'Product not found',
        });
      }

      if (dto.catalogId !== undefined && dto.catalogId !== product.catalogId) {
        await this.ensureCatalogExists(dto.catalogId);
        product.catalogId = dto.catalogId;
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
      throw new NotFoundException({
        error: 'PRODUCT_NOT_FOUND',
        message: 'Product not found',
      });
    }
    await this.products.remove(product);
  }

  async findByIdAdmin(id: number): Promise<ProductResponseDto> {
    const product = await this.products.findOne({
      where: { id },
      relations: [...PRODUCT_RELATIONS],
    });
    if (!product) {
      throw new NotFoundException({
        error: 'PRODUCT_NOT_FOUND',
        message: 'Product not found',
      });
    }
    return ProductResponseDto.fromEntity(product);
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
              content: this.normalizeBlocks(s.content),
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

  private normalizeBlocks(blocks: SectionBlockDto[]): SectionBlock[] {
    return blocks.map((block) => {
      if (block.type === 'list') {
        return { type: 'list', items: block.items ?? [] };
      }
      return { type: block.type, text: block.text ?? '' };
    });
  }

  private async ensureCatalogExists(catalogId: number): Promise<void> {
    const exists = await this.catalogs.existsBy({ id: catalogId });
    if (!exists) {
      throw new NotFoundException({
        error: 'CATALOG_NOT_FOUND',
        message: 'Catalog not found',
      });
    }
  }

  private async ensureSlugAvailable(
    slug: string,
    excludeId?: number,
  ): Promise<void> {
    const existing = await this.products.findOne({ where: { slug } });
    if (existing && existing.id !== excludeId) {
      throw new ConflictException({
        error: 'SLUG_TAKEN',
        message: 'Slug already in use',
      });
    }
  }
}
