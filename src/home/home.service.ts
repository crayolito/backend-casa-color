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
    const findProductStored = byKey.get('home.find-product');
    const footerStored = byKey.get('home.footer');
    const findProduct = this.normalizeFindProduct(
      this.asOrDefault(
        findProductStored,
        DEFAULT_HOME_FIND_PRODUCT,
      ) as HomeFindProductDto,
      findProductStored,
      footerStored,
    );
    const categoriesConfig = this.asOrDefault(
      byKey.get('home.categories'),
      DEFAULT_HOME_CATEGORIES,
    ) as HomeCategoriesDto;
    const footer = this.normalizeFooter(
      this.asOrDefault(footerStored, DEFAULT_HOME_FOOTER) as HomeFooterDto & {
        social?: HomeFooterDto['social'] & {
          twitter?: { url?: string; show?: boolean };
        };
      },
      footerStored,
    );
    const floating = this.asOrDefault(
      byKey.get('home.floating'),
      DEFAULT_HOME_FLOATING,
    ) as HomeFloatingDto;
    const nav = await this.normalizeNav(
      this.asOrDefault(
        byKey.get('home.nav'),
        DEFAULT_HOME_NAV,
      ) as HomeNavDto,
    );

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
          imageUrl: cat.cardImageUrl ?? null,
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

  /**
   * Si hay más de 5 ítems (límite actual del header), recorta y persiste.
   * El mínimo de 3 solo se exige al guardar.
   */
  private async normalizeNav(raw: HomeNavDto): Promise<HomeNavDto> {
    const items = Array.isArray(raw.items) ? raw.items : [];
    if (items.length <= 5) {
      return { ...raw, items };
    }
    const truncated: HomeNavDto = { ...raw, items: items.slice(0, 5) };
    await this.siteSettings.upsert('home.nav', {
      value: truncated as unknown as Record<string, unknown>,
    });
    return truncated;
  }

  /**
   * Colores de la franja viven en find-product. Si el stored no los tiene
   * y el footer guardó widgetsBgColor/widgetsTextColor (impl. previa), se migran.
   */
  private normalizeFindProduct(
    raw: HomeFindProductDto,
    findStored?: Record<string, unknown>,
    footerStored?: Record<string, unknown>,
  ): HomeFindProductDto {
    const storedColors =
      findStored && typeof findStored === 'object' && !Array.isArray(findStored)
        ? (findStored as {
            sectionBgColor?: string;
            sectionTextColor?: string;
          })
        : undefined;
    const footerColors =
      footerStored && typeof footerStored === 'object' && !Array.isArray(footerStored)
        ? (footerStored as {
            widgetsBgColor?: string;
            widgetsTextColor?: string;
          })
        : undefined;
    return {
      ...DEFAULT_HOME_FIND_PRODUCT,
      ...raw,
      sectionBgColor: this.hexOrDefault(
        storedColors?.sectionBgColor,
        this.hexOrDefault(
          footerColors?.widgetsBgColor,
          DEFAULT_HOME_FIND_PRODUCT.sectionBgColor,
        ),
      ),
      sectionTextColor: this.hexOrDefault(
        storedColors?.sectionTextColor,
        this.hexOrDefault(
          footerColors?.widgetsTextColor,
          DEFAULT_HOME_FIND_PRODUCT.sectionTextColor,
        ),
      ),
    };
  }

  /** Expand-contract: twitter → facebook; address/phones → columns. */
  private normalizeFooter(
    raw: HomeFooterDto & {
      social?: HomeFooterDto['social'] & {
        twitter?: { url?: string; show?: boolean };
      };
    },
    stored?: Record<string, unknown>,
  ): HomeFooterDto {
    const social = raw.social ?? DEFAULT_HOME_FOOTER.social;
    const facebook =
      social.facebook ??
      (social.twitter
        ? { url: social.twitter.url ?? '', show: !!social.twitter.show }
        : DEFAULT_HOME_FOOTER.social.facebook);
    const { widgetsBgColor: _bg, widgetsTextColor: _text, ...rest } = raw;
    return {
      ...DEFAULT_HOME_FOOTER,
      ...rest,
      columns: this.resolveFooterColumns(raw, stored),
      social: {
        instagram: social.instagram ?? DEFAULT_HOME_FOOTER.social.instagram,
        tiktok: social.tiktok ?? DEFAULT_HOME_FOOTER.social.tiktok,
        facebook,
      },
      copyright: raw.copyright ?? DEFAULT_HOME_FOOTER.copyright,
    };
  }

  private resolveFooterColumns(
    merged: HomeFooterDto,
    stored?: Record<string, unknown>,
  ): HomeFooterDto['columns'] {
    const src =
      stored && typeof stored === 'object' && !Array.isArray(stored)
        ? (stored as unknown as HomeFooterDto)
        : merged;

    if (Array.isArray(src.columns) && src.columns.length === 3) {
      const mapped = src.columns.map((col, index) =>
        this.normalizeFooterColumn(col, index, src),
      );
      return mapped;
    }

    if (src.address?.length || src.phones?.length) {
      const legal = (src.legalLinks ?? []).filter(
        (l) => !!l.label?.trim() && !!l.href?.trim(),
      );
      return [
        { type: 'text', lines: src.address ?? [], links: [] },
        {
          type: 'text',
          lines: ['Consultas y pedidos', ...(src.phones ?? [])],
          links: [],
        },
        legal.length > 0
          ? { type: 'links', links: legal, lines: [] }
          : { type: 'text', lines: [], links: [] },
      ];
    }

    return DEFAULT_HOME_FOOTER.columns;
  }

  private normalizeFooterColumn(
    col: NonNullable<HomeFooterDto['columns']>[number],
    index: number,
    src: HomeFooterDto,
  ): NonNullable<HomeFooterDto['columns']>[number] {
    const explicitType =
      col.type === 'links' || col.type === 'html' || col.type === 'text'
        ? col.type
        : null;
    const hasLinks = Array.isArray(col.links) && col.links.length > 0;
    const html = typeof col.html === 'string' ? col.html.trim() : '';
    const lines = (col.lines ?? []).map((line) => String(line)).slice(0, 8);

    if (explicitType === 'html' || (!explicitType && html && !hasLinks)) {
      return {
        type: 'html',
        lines: [],
        links: [],
        html: html.slice(0, 20000),
      };
    }

    if (explicitType === 'links' || (!explicitType && hasLinks)) {
      return {
        type: 'links',
        lines: [],
        links: (col.links ?? [])
          .filter((l) => !!l.label?.trim() && !!l.href?.trim())
          .slice(0, 8)
          .map((l) => ({ label: l.label.trim(), href: l.href.trim() })),
        html: '',
      };
    }

    // Columna 3 vacía + legalLinks legacy → migrar a links
    if (
      index === 2 &&
      !explicitType &&
      lines.every((l) => !l.trim()) &&
      !html &&
      (src.legalLinks?.length ?? 0) > 0
    ) {
      return {
        type: 'links',
        lines: [],
        html: '',
        links: (src.legalLinks ?? [])
          .filter((l) => !!l.label?.trim() && !!l.href?.trim())
          .slice(0, 8)
          .map((l) => ({
            label: String(l.label).trim(),
            href: String(l.href).trim(),
          })),
      };
    }

    return { type: 'text', lines, links: [], html: '' };
  }

  private hexOrDefault(
    value: string | undefined,
    fallback: string | undefined,
  ): string | undefined {
    return value && /^#[0-9A-Fa-f]{6}$/.test(value) ? value : fallback;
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
