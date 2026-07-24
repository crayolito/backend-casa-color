import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  buildPaginatedMeta,
  PaginatedMeta,
} from '../common/dto/pagination-query.dto';
import { BusinessException } from '../common/errors/business.exception';
import { ErrorCodes } from '../common/errors/error-codes';
import { slugify } from '../common/utils/slugify';
import { Category } from './entities/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { CategoryResponseDto } from './dto/category-response.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
  ) {}

  async findAllPublic(
    page: number,
    limit: number,
    search?: string,
  ): Promise<{ data: CategoryResponseDto[]; meta: PaginatedMeta }> {
    const qb = this.categories
      .createQueryBuilder('c')
      .loadRelationCountAndMap('c.catalogsCount', 'c.catalogs')
      .orderBy('c.name', 'ASC')
      .addOrderBy('c.id', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    if (search?.trim()) {
      qb.andWhere('c.name ILIKE :search', { search: `%${search.trim()}%` });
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
      shortDescription: dto.shortDescription ?? null,
      description: dto.description ?? null,
      imageUrl: dto.imageUrl ?? null,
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
    if (dto.shortDescription !== undefined)
      category.shortDescription = dto.shortDescription ?? null;
    if (dto.description !== undefined)
      category.description = dto.description ?? null;
    if (dto.imageUrl !== undefined) category.imageUrl = dto.imageUrl ?? null;

    const saved = await this.categories.save(category);
    return CategoryResponseDto.fromEntity(saved);
  }

  async remove(id: number): Promise<void> {
    const category = await this.findEntityById(id);
    await this.categories.remove(category);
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
