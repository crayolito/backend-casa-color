import { Injectable } from '@nestjs/common';
import { SiteSettingsService } from '../site-settings/site-settings.service';
import {
  DEFAULT_EMPRESA_CONTENT,
  DEFAULT_EMPRESA_TITLE_COLOR,
  EMPRESA_SETTING_KEY,
  EmpresaContent,
  EmpresaHero,
  EmpresaSection,
} from './empresa.defaults';
import { UpsertEmpresaDto } from './dto/upsert-empresa.dto';

const MAX_SECTIONS = 5;

@Injectable()
export class EmpresaService {
  constructor(private readonly siteSettings: SiteSettingsService) {}

  async getPublic(): Promise<EmpresaContent> {
    const rows = await this.siteSettings.findManyByKeys([EMPRESA_SETTING_KEY]);
    const raw = rows[0]?.value;
    if (!raw || typeof raw !== 'object') {
      return structuredClone(DEFAULT_EMPRESA_CONTENT);
    }
    return this.mergeWithDefaults(raw as Record<string, unknown>);
  }

  async upsert(dto: UpsertEmpresaDto): Promise<EmpresaContent> {
    const sections = dto.sections
      .map((s, index) => this.normalizeSection(s, index))
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .slice(0, MAX_SECTIONS);

    const value: EmpresaContent = {
      hero: this.normalizeHero(dto.hero ?? {}),
      sections:
        sections.length > 0
          ? sections
          : structuredClone(DEFAULT_EMPRESA_CONTENT.sections),
    };

    await this.siteSettings.upsert(EMPRESA_SETTING_KEY, {
      value: value as unknown as Record<string, unknown>,
    });

    return value;
  }

  private mergeWithDefaults(raw: Record<string, unknown>): EmpresaContent {
    const heroRaw =
      raw['hero'] && typeof raw['hero'] === 'object'
        ? (raw['hero'] as Record<string, unknown>)
        : {};
    const sectionsRaw = Array.isArray(raw['sections']) ? raw['sections'] : [];

    const sections = sectionsRaw
      .filter((s): s is Record<string, unknown> => !!s && typeof s === 'object')
      .map((s, index) => this.normalizeSection(s, index))
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .slice(0, MAX_SECTIONS);

    return {
      hero: this.normalizeHero(heroRaw),
      sections:
        sections.length > 0
          ? sections
          : structuredClone(DEFAULT_EMPRESA_CONTENT.sections),
    };
  }

  private normalizeHero(
    raw: Partial<EmpresaHero> | Record<string, unknown>,
  ): EmpresaHero {
    const imageUrlRaw = (raw as Record<string, unknown>)['imageUrl'];
    const imageUrl =
      typeof imageUrlRaw === 'string' ? imageUrlRaw.trim() : '';

    return { imageUrl };
  }

  private normalizeSection(
    raw: Partial<EmpresaSection> | Record<string, unknown>,
    index: number,
  ): EmpresaSection {
    const r = raw as Record<string, unknown>;
    const id =
      typeof r['id'] === 'string' && r['id'].trim()
        ? r['id'].trim()
        : `sec-${index + 1}`;
    const title =
      typeof r['title'] === 'string' ? r['title'].trim() : `Sección ${index + 1}`;
    const titleColor =
      typeof r['titleColor'] === 'string' &&
      /^#[0-9A-Fa-f]{6}$/.test(r['titleColor'].trim())
        ? r['titleColor'].trim()
        : DEFAULT_EMPRESA_TITLE_COLOR;
    const descriptionHtml =
      typeof r['descriptionHtml'] === 'string' ? r['descriptionHtml'] : '';
    const sideImageUrl =
      typeof r['sideImageUrl'] === 'string'
        ? r['sideImageUrl'].trim()
        : undefined;
    const sortOrder =
      typeof r['sortOrder'] === 'number' && Number.isFinite(r['sortOrder'])
        ? Math.max(0, Math.floor(r['sortOrder']))
        : index;

    return {
      id,
      title,
      titleColor,
      descriptionHtml,
      ...(sideImageUrl ? { sideImageUrl } : {}),
      sortOrder,
    };
  }
}
