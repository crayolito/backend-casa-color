import { SiteSetting } from '../entities/site-setting.entity';

export class SiteSettingResponseDto {
  key: string;
  value: Record<string, unknown>;
  updatedAt: Date;

  static fromEntity(entity: SiteSetting): SiteSettingResponseDto {
    return {
      key: entity.key,
      value: entity.value,
      updatedAt: entity.updatedAt,
    };
  }
}
