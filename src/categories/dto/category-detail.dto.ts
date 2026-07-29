import { CategoryResponseDto } from './category-response.dto';

export class CategoryProductRefDto {
  id: number;
  title: string;
  slug: string;
}

export class CategoryCatalogRefDto {
  id: number;
  name: string;
  slug: string;
  imageUrl: string | null;
  products: CategoryProductRefDto[];
}

/** Detalle público de categoría con catálogos y productos anidados. */
export class CategoryDetailDto extends CategoryResponseDto {
  catalogs: CategoryCatalogRefDto[];

  static fromEntityWithCatalogs(
    entity: Parameters<typeof CategoryResponseDto.fromEntity>[0],
    catalogs: CategoryCatalogRefDto[],
    catalogsCount?: number,
  ): CategoryDetailDto {
    return {
      ...CategoryResponseDto.fromEntity(entity, catalogsCount),
      catalogs,
    };
  }
}
