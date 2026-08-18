import { Catalog } from '../entities/catalog.entity';

export class CatalogResponseDto {
  id: number;
  categoryId: number | null;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  showCoverImage: boolean;
  pdfUrl: string | null;
  pdfButtonLabel: string;
  createdAt: Date;
  updatedAt: Date;
  /** IDs de categorías adicionales (sin la principal). */
  extraCategoryIds: number[];
  /** Detalle ligero de categorías adicionales (si la relación está cargada). */
  extraCategories: Array<{ id: number; name: string; slug: string }>;
  /** Categoría principal (si la relación está cargada). */
  category?: { id: number; name: string; slug: string };
  /** Cantidad de productos del catálogo (si se carga con loadRelationCountAndMap). */
  productsCount?: number;

  static fromEntity(
    entity: Catalog,
    productsCount?: number,
  ): CatalogResponseDto {
    const extras = entity.extraCategories ?? [];
    return {
      id: entity.id,
      categoryId: entity.categoryId,
      name: entity.name,
      slug: entity.slug,
      description: entity.description,
      imageUrl: entity.imageUrl,
      showCoverImage: entity.showCoverImage !== false,
      pdfUrl: entity.pdfUrl ?? null,
      pdfButtonLabel: entity.pdfButtonLabel ?? 'Descargar PDF',
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      extraCategoryIds: extras.map((c) => c.id),
      extraCategories: extras.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
      })),
      category: entity.category
        ? {
            id: entity.category.id,
            name: entity.category.name,
            slug: entity.category.slug,
          }
        : undefined,
      productsCount,
    };
  }
}
