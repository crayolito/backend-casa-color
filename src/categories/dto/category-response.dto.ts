import { Category } from '../entities/category.entity';

export class CategoryResponseDto {
  id: number;
  name: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  imageUrl: string | null;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
  /** Cantidad de catálogos con esta categoría como principal (si se carga). */
  catalogsCount?: number;

  static fromEntity(
    entity: Category,
    catalogsCount?: number,
  ): CategoryResponseDto {
    return {
      id: entity.id,
      name: entity.name,
      slug: entity.slug,
      shortDescription: entity.shortDescription,
      description: entity.description,
      imageUrl: entity.imageUrl,
      displayOrder: entity.displayOrder,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      catalogsCount,
    };
  }
}
