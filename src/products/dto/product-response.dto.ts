import { Product } from '../entities/product.entity';

export class ProductResponseDto {
  id: number;
  /** Primer catálogo (compat). NULL = producto suelto. */
  catalogId: number | null;
  catalogs: Array<{
    id: number;
    name: string;
    slug: string;
    categoryId: number | null;
    categoryName: string;
    categorySlug: string;
  }>;
  title: string;
  slug: string;
  description: string | null;
  mainImageUrl: string | null;
  technicalSheetUrl: string | null;
  isActive: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
  presentations: Array<{
    id: number;
    value: string;
    displayOrder: number;
  }>;
  finishes: Array<{
    id: number;
    name: string;
    imageUrl: string | null;
    displayOrder: number;
  }>;
  colors: Array<{
    id: number;
    name: string;
    hexCode: string | null;
    imageUrl: string | null;
    displayOrder: number;
  }>;
  colorsCount: number;
  sections: Array<{
    id: number;
    title: string;
    icon: string | null;
    titleColor: string | null;
    content: string;
    displayOrder: number;
  }>;
  images: Array<{
    id: number;
    url: string;
    publicId: string;
    isMain: boolean;
    displayOrder: number;
  }>;

  static fromEntity(entity: Product): ProductResponseDto {
    const catalogs = (entity.catalogs ?? [])
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id)
      .map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        categoryId: c.categoryId,
        categoryName: c.category?.name ?? '',
        categorySlug: c.category?.slug ?? '',
      }));

    const colors = (entity.colors ?? [])
      .slice()
      .sort((a, b) => a.displayOrder - b.displayOrder);

    return {
      id: entity.id,
      catalogId: entity.catalogId,
      catalogs:
        catalogs.length > 0
          ? catalogs
          : entity.catalog
            ? [
                {
                  id: entity.catalog.id,
                  name: entity.catalog.name,
                  slug: entity.catalog.slug,
                  categoryId: entity.catalog.categoryId,
                  categoryName: entity.catalog.category?.name ?? '',
                  categorySlug: entity.catalog.category?.slug ?? '',
                },
              ]
            : [],
      title: entity.title,
      slug: entity.slug,
      description: entity.description,
      mainImageUrl: entity.mainImageUrl,
      technicalSheetUrl: entity.technicalSheetUrl,
      isActive: entity.isActive,
      displayOrder: entity.displayOrder,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      presentations: (entity.presentations ?? [])
        .slice()
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((p) => ({
          id: p.id,
          value: p.value,
          displayOrder: p.displayOrder,
        })),
      finishes: (entity.finishes ?? [])
        .slice()
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((f) => ({
          id: f.id,
          name: f.name,
          imageUrl: f.imageUrl,
          displayOrder: f.displayOrder,
        })),
      colors: colors.map((c) => ({
        id: c.id,
        name: c.name,
        hexCode: c.hexCode,
        imageUrl: c.imageUrl,
        displayOrder: c.displayOrder,
      })),
      colorsCount: colors.length,
      sections: (entity.sections ?? [])
        .slice()
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((s) => ({
          id: s.id,
          title: s.title,
          icon: s.icon,
          titleColor: s.titleColor,
          content: typeof s.content === 'string' ? s.content : '',
          displayOrder: s.displayOrder,
        })),
      images: (entity.images ?? [])
        .slice()
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((i) => ({
          id: i.id,
          url: i.url,
          publicId: i.publicId,
          isMain: i.isMain,
          displayOrder: i.displayOrder,
        })),
    };
  }
}
