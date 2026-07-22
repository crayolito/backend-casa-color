import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UpsertSiteSettingDto } from './dto/upsert-site-setting.dto';
import { SiteSettingsService } from './site-settings.service';

@ApiTags('site-settings')
@Controller()
export class SiteSettingsController {
  constructor(private readonly siteSettingsService: SiteSettingsService) {}

  @Get('public/site-settings/:key')
  @ApiOkResponse({ description: 'Configuración del sitio por clave' })
  async findByKey(@Param('key') key: string) {
    const data = await this.siteSettingsService.findByKey(key);
    return { data };
  }

  @Put('admin/site-settings/:key')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ description: 'Configuración upsert' })
  async upsert(
    @Param('key') key: string,
    @Body() dto: UpsertSiteSettingDto,
  ) {
    const data = await this.siteSettingsService.upsert(key, dto);
    return { data };
  }

  @Delete('admin/site-settings/:key')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('key') key: string) {
    await this.siteSettingsService.remove(key);
  }
}
