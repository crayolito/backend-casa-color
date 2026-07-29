export class FichasTecnicasProductDto {
  id: number;
  title: string;
  slug: string;
  technicalSheetUrl: string;
}

export class FichasTecnicasCatalogDto {
  id: number;
  name: string;
  slug: string;
  products: FichasTecnicasProductDto[];
}

export class FichasTecnicasCategoryPublicDto {
  categoryId: number;
  label: string;
  imageUrl: string | null;
  slug: string;
  name: string;
  catalogs: FichasTecnicasCatalogDto[];
}

export class FichasTecnicasPublicDto {
  heroImageUrl: string | null;
  heading: string;
  categories: FichasTecnicasCategoryPublicDto[];
}
