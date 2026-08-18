import { Category } from '../entities/category.entity';

export class CategoryResponseDto {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  description2: string | null;
  coverImageUrl: string | null;
  cardImageUrl: string | null;
  showCoverImage: boolean;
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
      description: entity.description,
      description2: entity.description2,
      coverImageUrl: entity.coverImageUrl,
      cardImageUrl: entity.cardImageUrl,
      showCoverImage: entity.showCoverImage !== false,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      catalogsCount,
    };
  }
}
