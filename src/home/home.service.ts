import { HttpStatus, Injectable } from '@nestjs/common';
import { instanceToPlain, plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { BusinessException } from '../common/errors/business.exception';
import { ErrorCodes } from '../common/errors/error-codes';
import { CategoriesService } from '../categories/categories.service';
import { SiteSettingsService } from '../site-settings/site-settings.service';
import { HomeBannerDto } from './dto/home-banner.dto';
import { HomeCategoriesDto } from './dto/home-categories.dto';
import { HomeFindProductDto } from './dto/home-find-product.dto';
import { HomeFloatingDto } from './dto/home-floating.dto';
import { HomeFooterDto } from './dto/home-footer.dto';
import { HomeHeaderDto } from './dto/home-header.dto';
import { HomeNavDto } from './dto/home-nav.dto';
import {
  HomeResolvedCategoriesDto,
  HomeResponseDto,
} from './dto/home-response.dto';
import {
  DEFAULT_HOME_BANNER,
  DEFAULT_HOME_CATEGORIES,
  DEFAULT_HOME_FIND_PRODUCT,
  DEFAULT_HOME_FLOATING,
  DEFAULT_HOME_FOOTER,
  DEFAULT_HOME_HEADER,
  DEFAULT_HOME_NAV,
  HOME_SETTING_KEYS,
  HOME_SECTIONS,
  HomeSection,
  sectionToKey,
} from './home.defaults';

const SECTION_DTO_MAP = {
  header: HomeHeaderDto,
  banner: HomeBannerDto,
  'find-product': HomeFindProductDto,
  categories: HomeCategoriesDto,
  footer: HomeFooterDto,
  floating: HomeFloatingDto,
  nav: HomeNavDto,
} as const;

@Injectable()
export class HomeService {
  constructor(
    private readonly siteSettings: SiteSettingsService,
    private readonly categoriesService: CategoriesService,
  ) {}

  async getAggregatedHome(): Promise<HomeResponseDto> {
    const rows = await this.siteSettings.findManyByKeys([...HOME_SETTING_KEYS]);
    const byKey = new Map(rows.map((r) => [r.key, r.value]));

    const headerRaw = this.asOrDefault(
      byKey.get('home.header'),
      DEFAULT_HOME_HEADER,
    ) as HomeHeaderDto & { logo?: { imageUrl?: string; altText?: string } };
    const header = this.normalizeHeader(headerRaw);
    const banner = this.asOrDefault(
      byKey.get('home.banner'),
      DEFAULT_HOME_BANNER,
    ) as HomeBannerDto;
    const findProduct = this.asOrDefault(
      byKey.get('home.find-product'),
      DEFAULT_HOME_FIND_PRODUCT,
    ) as HomeFindProductDto;
    const categoriesConfig = this.asOrDefault(
      byKey.get('home.categories'),
      DEFAULT_HOME_CATEGORIES,
    ) as HomeCategoriesDto;
    const footer = this.normalizeFooter(
      this.asOrDefault(
        byKey.get('home.footer'),
        DEFAULT_HOME_FOOTER,
      ) as HomeFooterDto & {
        social?: HomeFooterDto['social'] & {
          twitter?: { url?: string; show?: boolean };
        };
      },
    );
    const floating = this.asOrDefault(
      byKey.get('home.floating'),
      DEFAULT_HOME_FLOATING,
    ) as HomeFloatingDto;
    const nav = this.asOrDefault(
      byKey.get('home.nav'),
      DEFAULT_HOME_NAV,
    ) as HomeNavDto;

    const categories = await this.resolveCategories(categoriesConfig);

    return {
      header,
      banner,
      findProduct,
      categories,
      footer,
      floating,
      nav,
    };
  }

  async upsertSection(
    section: string,
    body: Record<string, unknown>,
  ): Promise<{ key: string; value: Record<string, unknown>; updatedAt: Date }> {
    if (!this.isHomeSection(section)) {
      throw new BusinessException(
        ErrorCodes.HOME_SECTION_INVALID,
        `Sección inválida. Válidas: ${HOME_SECTIONS.join(', ')}`,
        HttpStatus.BAD_REQUEST,
      );
    }

    const DtoClass = SECTION_DTO_MAP[section];
    const instance = plainToInstance(DtoClass as new () => object, body, {
      enableImplicitConversion: true,
    });
    const errors = await validate(instance, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    if (errors.length > 0) {
      throw new BusinessException(
        ErrorCodes.VALIDATION_ERROR,
        'Datos de sección inválidos',
        HttpStatus.UNPROCESSABLE_ENTITY,
        {
          errors: errors.flatMap((e) =>
            Object.values(e.constraints ?? {}).map((message) => ({
              field: e.property,
              code: ErrorCodes.VALIDATION_ERROR,
              message,
            })),
          ),
        },
      );
    }

    const key = sectionToKey(section);
    // Serializar a plain object: evita guardar prototipos de class-transformer
    // y garantiza que el jsonb refleje exactamente lo validado.
    const value = instanceToPlain(instance) as Record<string, unknown>;
    const saved = await this.siteSettings.upsert(key, { value });
    return {
      key: saved.key,
      value: saved.value,
      updatedAt: saved.updatedAt,
    };
  }

  private async resolveCategories(
    config: HomeCategoriesDto,
  ): Promise<HomeResolvedCategoriesDto> {
    const sorted = [...(config.items ?? [])].sort(
      (a, b) => a.displayOrder - b.displayOrder,
    );
    const ids = sorted.map((i) => i.categoryId);
    const categories = await this.categoriesService.findByIds(ids);
    const byId = new Map(categories.map((c) => [c.id, c]));

    if (ids.length === 0) {
      return {
        title: config.title || DEFAULT_HOME_CATEGORIES.title,
        items: [],
      };
    }

    const treesByCategory =
      await this.categoriesService.getCatalogTreesForCategoryIds(ids);

    const items = sorted
      .map((item) => {
        const cat = byId.get(item.categoryId);
        if (!cat) {
          return null;
        }
        const catalogs = (treesByCategory.get(cat.id) ?? []).map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          products: c.products,
        }));
        return {
          categoryId: cat.id,
          name: cat.name,
          slug: cat.slug,
          displayOrder: item.displayOrder,
          description: item.description ?? cat.description ?? null,
          description2: item.description2 ?? cat.description2 ?? null,
          imageUrl: item.imageUrl ?? cat.imageUrl ?? null,
          catalogs,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return {
      title: config.title || DEFAULT_HOME_CATEGORIES.title,
      items,
    };
  }

  private normalizeHeader(
    raw: HomeHeaderDto & { logo?: { imageUrl?: string; altText?: string } },
  ): HomeHeaderDto {
    if (raw.imageUrl) {
      return {
        imageUrl: raw.imageUrl,
        altText: raw.altText ?? DEFAULT_HOME_HEADER.altText,
        link: raw.link ?? DEFAULT_HOME_HEADER.link,
      };
    }
    if (raw.logo?.imageUrl) {
      return {
        imageUrl: raw.logo.imageUrl,
        altText: raw.logo.altText ?? DEFAULT_HOME_HEADER.altText,
        link: raw.link ?? '/',
      };
    }
    return DEFAULT_HOME_HEADER;
  }

  /** Expand-contract: twitter legacy → facebook. */
  private normalizeFooter(
    raw: HomeFooterDto & {
      social?: HomeFooterDto['social'] & {
        twitter?: { url?: string; show?: boolean };
      };
    },
  ): HomeFooterDto {
    const social = raw.social ?? DEFAULT_HOME_FOOTER.social;
    const facebook =
      social.facebook ??
      (social.twitter
        ? { url: social.twitter.url ?? '', show: !!social.twitter.show }
        : DEFAULT_HOME_FOOTER.social.facebook);
    return {
      ...DEFAULT_HOME_FOOTER,
      ...raw,
      social: {
        instagram: social.instagram ?? DEFAULT_HOME_FOOTER.social.instagram,
        tiktok: social.tiktok ?? DEFAULT_HOME_FOOTER.social.tiktok,
        facebook,
      },
      copyright: raw.copyright ?? DEFAULT_HOME_FOOTER.copyright,
    };
  }

  private asOrDefault(
    value: Record<string, unknown> | undefined,
    fallback: object,
  ): object {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return fallback;
    }
    return { ...fallback, ...value };
  }

  private isHomeSection(value: string): value is HomeSection {
    return (HOME_SECTIONS as string[]).includes(value);
  }
}
