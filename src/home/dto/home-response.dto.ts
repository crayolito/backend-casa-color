import { HomeBannerDto } from './home-banner.dto';
import { HomeFindProductDto } from './home-find-product.dto';
import { HomeFloatingDto } from './home-floating.dto';
import { HomeFooterDto } from './home-footer.dto';
import { HomeHeaderDto } from './home-header.dto';
import { HomeNavDto } from './home-nav.dto';

export class HomeCategoryProductRefDto {
  id: number;
  title: string;
  slug: string;
}

export class HomeCategoryCatalogRefDto {
  id: number;
  name: string;
  slug: string;
  products: HomeCategoryProductRefDto[];
}

export class HomeResolvedCategoryDto {
  categoryId: number;
  name: string;
  slug: string;
  displayOrder: number;
  description: string | null;
  description2: string | null;
  imageUrl: string | null;
  catalogs: HomeCategoryCatalogRefDto[];
}

export class HomeResolvedCategoriesDto {
  title: string;
  items: HomeResolvedCategoryDto[];
}

export class HomeResponseDto {
  header: HomeHeaderDto;
  banner: HomeBannerDto;
  findProduct: HomeFindProductDto;
  categories: HomeResolvedCategoriesDto;
  footer: HomeFooterDto;
  floating: HomeFloatingDto;
  nav: HomeNavDto;
}
