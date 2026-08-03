import { Module } from '@nestjs/common';
import { SiteSettingsModule } from '../site-settings/site-settings.module';
import { CartasPageController } from './cartas-page.controller';
import { CartasPageService } from './cartas-page.service';

@Module({
  imports: [SiteSettingsModule],
  controllers: [CartasPageController],
  providers: [CartasPageService],
  exports: [CartasPageService],
})
export class CartasPageModule {}
