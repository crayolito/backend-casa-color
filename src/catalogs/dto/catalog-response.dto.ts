import { Catalog } from '../entities/catalog.entity';

export class CatalogResponseDto {
  id: number;
  categoryId: number;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
  /** IDs de categorías adicionales (sin la principal). */
  extraCategoryIds: number[];
  /** Detalle ligero de categorías adicionales (si la relación está cargada). */
  extraCategories: Array<{ id: number; name: string; slug: string }>;

  static fromEntity(entity: Catalog): CatalogResponseDto {
    const extras = entity.extraCategories ?? [];
    return {
      id: entity.id,
      categoryId: entity.categoryId,
      name: entity.name,
      slug: entity.slug,
      description: entity.description,
      imageUrl: entity.imageUrl,
      displayOrder: entity.displayOrder,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      extraCategoryIds: extras.map((c) => c.id),
      extraCategories: extras.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
      })),
    };
  }
}
