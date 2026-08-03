import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { Catalog } from '../catalogs/entities/catalog.entity';
import { Category } from '../categories/entities/category.entity';
import { Product } from '../products/entities/product.entity';

export interface AdminSearchProductHit {
  id: number;
  title: string;
  slug: string;
  isActive: boolean;
}

export interface AdminSearchCatalogHit {
  id: number;
  name: string;
  slug: string;
}

export interface AdminSearchCategoryHit {
  id: number;
  name: string;
  slug: string;
}

export interface AdminSearchResult {
  products: AdminSearchProductHit[];
  catalogs: AdminSearchCatalogHit[];
  categories: AdminSearchCategoryHit[];
}

const MAX_HITS = 5;

@Injectable()
export class AdminSearchService {
  constructor(
    @InjectRepository(Product)
    private readonly products: Repository<Product>,
    @InjectRepository(Catalog)
    private readonly catalogs: Repository<Catalog>,
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
  ) {}

  async search(q?: string): Promise<AdminSearchResult> {
    const term = q?.trim() ?? '';
    if (term.length < 2) {
      return { products: [], catalogs: [], categories: [] };
    }

    const pattern = `%${term}%`;

    const [productRows, catalogRows, categoryRows] = await Promise.all([
      this.products.find({
        where: [{ title: ILike(pattern) }, { slug: ILike(pattern) }],
        select: ['id', 'title', 'slug', 'isActive'],
        order: { title: 'ASC' },
        take: MAX_HITS,
      }),
      this.catalogs.find({
        where: [{ name: ILike(pattern) }, { slug: ILike(pattern) }],
        select: ['id', 'name', 'slug'],
        order: { name: 'ASC' },
        take: MAX_HITS,
      }),
      this.categories.find({
        where: [{ name: ILike(pattern) }, { slug: ILike(pattern) }],
        select: ['id', 'name', 'slug'],
        order: { name: 'ASC' },
        take: MAX_HITS,
      }),
    ]);

    return {
      products: productRows.map((row) => ({
        id: row.id,
        title: row.title,
        slug: row.slug,
        isActive: row.isActive,
      })),
      catalogs: catalogRows.map((row) => ({
        id: row.id,
        name: row.name,
        slug: row.slug,
      })),
      categories: categoryRows.map((row) => ({
        id: row.id,
        name: row.name,
        slug: row.slug,
      })),
    };
  }
}
