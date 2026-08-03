import { Module } from '@nestjs/common';
import { SiteSettingsModule } from '../site-settings/site-settings.module';
import { CatalogosPageController } from './catalogos-page.controller';
import { CatalogosPageService } from './catalogos-page.service';

@Module({
  imports: [SiteSettingsModule],
  controllers: [CatalogosPageController],
  providers: [CatalogosPageService],
  exports: [CatalogosPageService],
})
export class CatalogosPageModule {}
