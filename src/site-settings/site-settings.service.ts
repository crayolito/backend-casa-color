import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SiteSetting } from './entities/site-setting.entity';
import { SiteSettingResponseDto } from './dto/site-setting-response.dto';
import { UpsertSiteSettingDto } from './dto/upsert-site-setting.dto';

@Injectable()
export class SiteSettingsService {
  constructor(
    @InjectRepository(SiteSetting)
    private readonly settings: Repository<SiteSetting>,
  ) {}

  async findByKey(key: string): Promise<SiteSettingResponseDto> {
    const setting = await this.settings.findOne({ where: { key } });
    if (!setting) {
      throw new NotFoundException({
        error: 'SITE_SETTING_NOT_FOUND',
        message: 'Site setting not found',
      });
    }
    return SiteSettingResponseDto.fromEntity(setting);
  }

  async upsert(
    key: string,
    dto: UpsertSiteSettingDto,
  ): Promise<SiteSettingResponseDto> {
    let setting = await this.settings.findOne({ where: { key } });
    if (!setting) {
      setting = this.settings.create({ key, value: dto.value });
    } else {
      setting.value = dto.value;
    }
    const saved = await this.settings.save(setting);
    return SiteSettingResponseDto.fromEntity(saved);
  }

  async remove(key: string): Promise<void> {
    const setting = await this.settings.findOne({ where: { key } });
    if (!setting) {
      throw new NotFoundException({
        error: 'SITE_SETTING_NOT_FOUND',
        message: 'Site setting not found',
      });
    }
    await this.settings.remove(setting);
  }
}
