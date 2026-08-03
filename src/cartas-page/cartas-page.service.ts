import { Injectable } from '@nestjs/common';
import { SiteSettingsService } from '../site-settings/site-settings.service';
import {
  CARTAS_PAGE_SETTING_KEY,
  CartasPageContent,
  DEFAULT_CARTAS_PAGE_CONTENT,
} from './cartas-page.defaults';
import { UpsertCartasPageDto } from './dto/upsert-cartas-page.dto';

@Injectable()
export class CartasPageService {
  constructor(private readonly siteSettings: SiteSettingsService) {}

  async getPublic(): Promise<CartasPageContent> {
    const rows = await this.siteSettings.findManyByKeys([
      CARTAS_PAGE_SETTING_KEY,
    ]);
    const raw = rows[0]?.value;
    if (!raw || typeof raw !== 'object') {
      return structuredClone(DEFAULT_CARTAS_PAGE_CONTENT);
    }
    return this.mergeWithDefaults(raw as Record<string, unknown>);
  }

  async upsert(dto: UpsertCartasPageDto): Promise<CartasPageContent> {
    const value = this.normalize(dto);
    await this.siteSettings.upsert(CARTAS_PAGE_SETTING_KEY, {
      value: value as unknown as Record<string, unknown>,
    });
    return value;
  }

  private mergeWithDefaults(raw: Record<string, unknown>): CartasPageContent {
    return this.normalize({
      heroImageUrl: this.asNullableString(raw['heroImageUrl']),
    });
  }

  private normalize(dto: UpsertCartasPageDto): CartasPageContent {
    return {
      heroImageUrl: this.asNullableString(dto.heroImageUrl),
    };
  }

  private asNullableString(value: unknown): string | null {
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    return trimmed || null;
  }
}
