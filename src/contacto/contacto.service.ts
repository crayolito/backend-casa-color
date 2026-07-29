import { Injectable } from '@nestjs/common';
import { BranchesService } from '../branches/branches.service';
import { BranchResponseDto } from '../branches/dto/branch-response.dto';
import { SiteSettingsService } from '../site-settings/site-settings.service';
import {
  CONTACTO_SETTING_KEY,
  ContactoSettings,
  DEFAULT_CONTACTO_SETTINGS,
} from './contacto.defaults';

@Injectable()
export class ContactoService {
  constructor(
    private readonly siteSettings: SiteSettingsService,
    private readonly branchesService: BranchesService,
  ) {}

  async getPublic(): Promise<{
    settings: ContactoSettings;
    branches: BranchResponseDto[];
  }> {
    const settings = await this.resolveSettings();
    const { data: branches } = await this.branchesService.findAllPublic(1, 100);
    return { settings, branches };
  }

  private async resolveSettings(): Promise<ContactoSettings> {
    const rows = await this.siteSettings.findManyByKeys([CONTACTO_SETTING_KEY]);
    const raw = rows[0]?.value;
    if (!raw || typeof raw !== 'object') {
      return { ...DEFAULT_CONTACTO_SETTINGS };
    }
    return this.mergeWithDefaults(raw as Record<string, unknown>);
  }

  private mergeWithDefaults(
    raw: Record<string, unknown>,
  ): ContactoSettings {
    const addressLines = Array.isArray(raw['centralAddressLines'])
      ? (raw['centralAddressLines'] as unknown[]).filter(
          (l): l is string => typeof l === 'string',
        )
      : DEFAULT_CONTACTO_SETTINGS.centralAddressLines;

    return {
      heroImageUrl:
        typeof raw['heroImageUrl'] === 'string'
          ? raw['heroImageUrl']
          : DEFAULT_CONTACTO_SETTINGS.heroImageUrl,
      centralAddressLines:
        addressLines.length > 0
          ? addressLines
          : DEFAULT_CONTACTO_SETTINGS.centralAddressLines,
      centralPhone:
        typeof raw['centralPhone'] === 'string'
          ? raw['centralPhone']
          : DEFAULT_CONTACTO_SETTINGS.centralPhone,
      centralWhatsapp:
        typeof raw['centralWhatsapp'] === 'string'
          ? raw['centralWhatsapp']
          : DEFAULT_CONTACTO_SETTINGS.centralWhatsapp,
      centralEmail:
        typeof raw['centralEmail'] === 'string'
          ? raw['centralEmail']
          : DEFAULT_CONTACTO_SETTINGS.centralEmail,
      attentionLabel:
        typeof raw['attentionLabel'] === 'string'
          ? raw['attentionLabel']
          : DEFAULT_CONTACTO_SETTINGS.attentionLabel,
      infoRequestLabel:
        typeof raw['infoRequestLabel'] === 'string'
          ? raw['infoRequestLabel']
          : DEFAULT_CONTACTO_SETTINGS.infoRequestLabel,
    };
  }
}
