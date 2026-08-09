import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Not, Repository } from 'typeorm';
import { BusinessException } from '../common/errors/business.exception';
import { ErrorCodes } from '../common/errors/error-codes';
import { Catalog } from '../catalogs/entities/catalog.entity';
import { Category } from '../categories/entities/category.entity';
import { Product } from '../products/entities/product.entity';
import { SiteSettingsService } from '../site-settings/site-settings.service';
import {
  FichasTecnicasCatalogDto,
  FichasTecnicasPublicDto,
} from './dto/fichas-tecnicas-public.dto';
import {
  FichasTecnicasCategoryDto,
  UpsertFichasTecnicasDto,
} from './dto/upsert-fichas-tecnicas.dto';

const SETTING_KEY = 'fichas_tecnicas';
const DEFAULT_HEADING = 'Fichas Técnicas';

interface StoredFichasValue {
  heroImageUrl?: string | null;
  heading?: string;
  categories?: FichasTecnicasCategoryDto[];
}

@Injectable()
export class FichasTecnicasService {
  constructor(
    private readonly siteSettings: SiteSettingsService,
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
    @InjectRepository(Catalog)
    private readonly catalogs: Repository<Catalog>,
    @InjectRepository(Product)
    private readonly products: Repository<Product>,
  ) {}

  async getPublic(): Promise<FichasTecnicasPublicDto> {
    const stored = await this.readStored();
    if (!stored?.categories?.length) {
      return {
        heroImageUrl: stored?.heroImageUrl ?? null,
        heading: stored?.heading?.trim() || DEFAULT_HEADING,
        categories: [],
      };
    }

    const categoryIds = stored.categories.map((c) => c.categoryId);
    const categoryRows = await this.categories.find({
      where: { id: In(categoryIds) },
    });
    const byId = new Map(categoryRows.map((c) => [c.id, c]));

    const trees = await this.buildCatalogTrees(categoryIds);

    const categories = stored.categories
      .map((cfg) => {
        const entity = byId.get(cfg.categoryId);
        if (!entity) return null;
        return {
          categoryId: entity.id,
          label: entity.name,
          imageUrl: entity.cardImageUrl?.trim() || null,
          slug: entity.slug,
          name: entity.name,
          catalogs: trees.get(entity.id) ?? [],
        };
      })
      .filter((c): c is NonNullable<typeof c> => c !== null);

    return {
      heroImageUrl: stored.heroImageUrl?.trim() || null,
      heading: stored.heading?.trim() || DEFAULT_HEADING,
      categories,
    };
  }

  async upsert(dto: UpsertFichasTecnicasDto): Promise<FichasTecnicasPublicDto> {
    this.assertCategoryCount(dto.categories.length);

    const ids = dto.categories.map((c) => c.categoryId);
    if (new Set(ids).size !== ids.length) {
      throw new BusinessException(
        ErrorCodes.FICHAS_TECNICAS_INVALID,
        'Las categorías no pueden repetirse',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const found = await this.categories.find({ where: { id: In(ids) } });
    if (found.length !== ids.length) {
      throw new BusinessException(
        ErrorCodes.CATEGORY_NOT_FOUND,
        'Una o más categorías no existen',
        HttpStatus.NOT_FOUND,
      );
    }

    const byId = new Map(found.map((c) => [c.id, c]));

    const value: StoredFichasValue = {
      heroImageUrl: dto.heroImageUrl?.trim() || null,
      heading: dto.heading.trim() || DEFAULT_HEADING,
      categories: dto.categories.map((c) => {
        const entity = byId.get(c.categoryId)!;
        return {
          categoryId: c.categoryId,
          imageUrl: entity.cardImageUrl?.trim() || null,
          label: entity.name,
        };
      }),
    };

    await this.siteSettings.upsert(SETTING_KEY, { value: value as Record<string, unknown> });
    return this.getPublic();
  }

  private assertCategoryCount(count: number): void {
    if (count < 3 || count > 4) {
      throw new BusinessException(
        ErrorCodes.FICHAS_TECNICAS_INVALID,
        'Debés elegir entre 3 y 4 categorías',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
  }

  private async readStored(): Promise<StoredFichasValue | null> {
    const rows = await this.siteSettings.findManyByKeys([SETTING_KEY]);
    const row = rows[0];
    if (!row?.value || typeof row.value !== 'object') {
      return null;
    }
    return row.value as StoredFichasValue;
  }

  private async buildCatalogTrees(
    categoryIds: number[],
  ): Promise<Map<number, FichasTecnicasCatalogDto[]>> {
    const result = new Map<number, FichasTecnicasCatalogDto[]>();
    if (categoryIds.length === 0) {
      return result;
    }

    const catalogs = await this.catalogs
      .createQueryBuilder('c')
      .leftJoinAndSelect('c.extraCategories', 'extra')
      .where('c.categoryId IN (:...ids)', { ids: categoryIds })
      .orWhere('extra.id IN (:...ids)', { ids: categoryIds })
      .orderBy('c.name', 'ASC')
      .addOrderBy('c.id', 'ASC')
      .getMany();

    const catalogIds = [...new Set(catalogs.map((c) => c.id))];
    const productsByCatalog = new Map<
      number,
      Array<{
        id: number;
        title: string;
        slug: string;
        technicalSheetUrl: string;
      }>
    >();

    if (catalogIds.length > 0) {
      // Solo columnas necesarias (sin joinAndSelect de colecciones).
      const mnRows: Array<{
        id: number;
        title: string;
        slug: string;
        catalogId: number;
        technicalSheetUrl: string | null;
      }> = await this.products
        .createQueryBuilder('p')
        .innerJoin('p.catalogs', 'pc')
        .select('p.id', 'id')
        .addSelect('p.title', 'title')
        .addSelect('p.slug', 'slug')
        .addSelect('pc.id', 'catalogId')
        .addSelect('p.technicalSheetUrl', 'technicalSheetUrl')
        .where('pc.id IN (:...catalogIds)', { catalogIds })
        .andWhere('p.isActive = :active', { active: true })
        .andWhere('p.technicalSheetUrl IS NOT NULL')
        .andWhere(`p.technicalSheetUrl <> ''`)
        .orderBy('p.displayOrder', 'ASC')
        .addOrderBy('p.id', 'ASC')
        .getRawMany();

      for (const row of mnRows) {
        const url = row.technicalSheetUrl?.trim();
        if (!url || !catalogIds.includes(row.catalogId)) continue;
        const list = productsByCatalog.get(row.catalogId) ?? [];
        if (!list.some((x) => x.id === row.id)) {
          list.push({
            id: row.id,
            title: row.title,
            slug: row.slug,
            technicalSheetUrl: url,
          });
        }
        productsByCatalog.set(row.catalogId, list);
      }

      const primaryProducts = await this.products.find({
        where: {
          catalogId: In(catalogIds),
          isActive: true,
          technicalSheetUrl: Not(IsNull()),
        },
        select: [
          'id',
          'title',
          'slug',
          'displayOrder',
          'catalogId',
          'technicalSheetUrl',
        ],
        order: { displayOrder: 'ASC', id: 'ASC' },
      });

      for (const p of primaryProducts) {
        if (p.catalogId === null) continue;
        const url = p.technicalSheetUrl?.trim();
        if (!url) continue;
        const list = productsByCatalog.get(p.catalogId) ?? [];
        if (!list.some((x) => x.id === p.id)) {
          list.push({
            id: p.id,
            title: p.title,
            slug: p.slug,
            technicalSheetUrl: url,
          });
        }
        productsByCatalog.set(p.catalogId, list);
      }
    }

    for (const categoryId of categoryIds) {
      const catCatalogs = catalogs.filter(
        (c) =>
          c.categoryId === categoryId ||
          (c.extraCategories ?? []).some((e) => e.id === categoryId),
      );
      result.set(
        categoryId,
        catCatalogs.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          products: productsByCatalog.get(c.id) ?? [],
        })),
      );
    }

    return result;
  }
}
