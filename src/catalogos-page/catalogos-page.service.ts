import { Injectable } from '@nestjs/common';
import { SiteSettingsService } from '../site-settings/site-settings.service';
import {
  CATALOGOS_PAGE_SETTING_KEY,
  CatalogosPageContent,
  DEFAULT_CATALOGOS_PAGE_CONTENT,
} from './catalogos-page.defaults';
import { UpsertCatalogosPageDto } from './dto/upsert-catalogos-page.dto';

@Injectable()
export class CatalogosPageService {
  constructor(private readonly siteSettings: SiteSettingsService) {}

  async getPublic(): Promise<CatalogosPageContent> {
    const rows = await this.siteSettings.findManyByKeys([
      CATALOGOS_PAGE_SETTING_KEY,
    ]);
    const raw = rows[0]?.value;
    if (!raw || typeof raw !== 'object') {
      return structuredClone(DEFAULT_CATALOGOS_PAGE_CONTENT);
    }
    return this.mergeWithDefaults(raw as Record<string, unknown>);
  }

  async upsert(dto: UpsertCatalogosPageDto): Promise<CatalogosPageContent> {
    const value = this.normalize(dto);
    await this.siteSettings.upsert(CATALOGOS_PAGE_SETTING_KEY, {
      value: value as unknown as Record<string, unknown>,
    });
    return value;
  }

  private mergeWithDefaults(
    raw: Record<string, unknown>,
  ): CatalogosPageContent {
    return this.normalize({
      imageUrl: this.asNullableString(raw['imageUrl']),
      pdfUrl: this.asNullableString(raw['pdfUrl']),
      pdfButtonLabel:
        typeof raw['pdfButtonLabel'] === 'string'
          ? raw['pdfButtonLabel']
          : undefined,
    });
  }

  private normalize(dto: UpsertCatalogosPageDto): CatalogosPageContent {
    const label = dto.pdfButtonLabel?.trim();
    return {
      imageUrl: this.asNullableString(dto.imageUrl),
      pdfUrl: this.asNullableString(dto.pdfUrl),
      pdfButtonLabel: label || DEFAULT_CATALOGOS_PAGE_CONTENT.pdfButtonLabel,
    };
  }

  private asNullableString(value: unknown): string | null {
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    return trimmed || null;
  }
}
