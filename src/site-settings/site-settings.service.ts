import { Injectable, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { BusinessException } from '../common/errors/business.exception';
import { ErrorCodes } from '../common/errors/error-codes';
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
      throw new BusinessException(
        ErrorCodes.SITE_SETTING_NOT_FOUND,
        'Configuración no encontrada',
        HttpStatus.NOT_FOUND,
      );
    }
    return SiteSettingResponseDto.fromEntity(setting);
  }

  /** Lectura blanda: no lanza si falta alguna clave. */
  async findManyByKeys(keys: string[]): Promise<SiteSetting[]> {
    if (keys.length === 0) {
      return [];
    }
    return this.settings.find({ where: { key: In(keys) } });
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
      throw new BusinessException(
        ErrorCodes.SITE_SETTING_NOT_FOUND,
        'Configuración no encontrada',
        HttpStatus.NOT_FOUND,
      );
    }
    await this.settings.remove(setting);
  }
}
