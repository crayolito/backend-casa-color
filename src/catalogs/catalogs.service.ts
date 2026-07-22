import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from '../categories/entities/category.entity';
import {
  buildPaginatedMeta,
  PaginatedMeta,
} from '../common/dto/pagination-query.dto';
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
  ) {}

  async findAllPublic(
    page: number,
    limit: number,
    categoryId?: number,
    search?: string,
  ): Promise<{ data: CatalogResponseDto[]; meta: PaginatedMeta }> {
    const qb = this.catalogs
      .createQueryBuilder('c')
      .orderBy('c.display_order', 'ASC')
      .addOrderBy('c.id', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    if (categoryId) {
      qb.andWhere('c.category_id = :categoryId', { categoryId });
    }
    if (search?.trim()) {
      qb.andWhere('c.name ILIKE :search', { search: `%${search.trim()}%` });
    }

    const [rows, total] = await qb.getManyAndCount();
    return {
      data: rows.map(CatalogResponseDto.fromEntity),
      meta: buildPaginatedMeta(page, limit, total),
    };
  }

  async findBySlug(slug: string): Promise<CatalogResponseDto> {
    const catalog = await this.catalogs.findOne({ where: { slug } });
    if (!catalog) {
      throw new NotFoundException({
        error: 'CATALOG_NOT_FOUND',
        message: 'Catalog not found',
      });
    }
    return CatalogResponseDto.fromEntity(catalog);
  }

  async create(dto: CreateCatalogDto): Promise<CatalogResponseDto> {
    await this.ensureCategoryExists(dto.categoryId);
    const slug = dto.slug?.trim() || slugify(dto.name);
    await this.ensureSlugAvailable(slug);

    const catalog = this.catalogs.create({
      categoryId: dto.categoryId,
      name: dto.name,
      slug,
      description: dto.description ?? null,
      imageUrl: dto.imageUrl ?? null,
      displayOrder: dto.displayOrder ?? 0,
    });
    const saved = await this.catalogs.save(catalog);
    return CatalogResponseDto.fromEntity(saved);
  }

  async update(id: number, dto: UpdateCatalogDto): Promise<CatalogResponseDto> {
    const catalog = await this.findEntityById(id);

    if (dto.categoryId !== undefined && dto.categoryId !== catalog.categoryId) {
      await this.ensureCategoryExists(dto.categoryId);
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
    if (dto.displayOrder !== undefined) catalog.displayOrder = dto.displayOrder;

    const saved = await this.catalogs.save(catalog);
    return CatalogResponseDto.fromEntity(saved);
  }

  async remove(id: number): Promise<void> {
    const catalog = await this.findEntityById(id);
    await this.catalogs.remove(catalog);
  }

  private async findEntityById(id: number): Promise<Catalog> {
    const catalog = await this.catalogs.findOne({ where: { id } });
    if (!catalog) {
      throw new NotFoundException({
        error: 'CATALOG_NOT_FOUND',
        message: 'Catalog not found',
      });
    }
    return catalog;
  }

  private async ensureCategoryExists(categoryId: number): Promise<void> {
    const exists = await this.categories.existsBy({ id: categoryId });
    if (!exists) {
      throw new NotFoundException({
        error: 'CATEGORY_NOT_FOUND',
        message: 'Category not found',
      });
    }
  }

  private async ensureSlugAvailable(
    slug: string,
    excludeId?: number,
  ): Promise<void> {
    const existing = await this.catalogs.findOne({ where: { slug } });
    if (existing && existing.id !== excludeId) {
      throw new ConflictException({
        error: 'SLUG_TAKEN',
        message: 'Slug already in use',
      });
    }
  }
}
