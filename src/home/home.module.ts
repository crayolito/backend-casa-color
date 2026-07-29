import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module';
import { SiteSettingsModule } from '../site-settings/site-settings.module';
import { HomeController } from './home.controller';
import { HomeService } from './home.service';

@Module({
  imports: [SiteSettingsModule, CategoriesModule],
  controllers: [HomeController],
  providers: [HomeService],
})
export class HomeModule {}
