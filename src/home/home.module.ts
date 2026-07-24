import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CategoriesModule } from '../categories/categories.module';
import { Catalog } from '../catalogs/entities/catalog.entity';
import { Product } from '../products/entities/product.entity';
import { SiteSettingsModule } from '../site-settings/site-settings.module';
import { HomeController } from './home.controller';
import { HomeService } from './home.service';

@Module({
  imports: [
    SiteSettingsModule,
    CategoriesModule,
    TypeOrmModule.forFeature([Catalog, Product]),
  ],
  controllers: [HomeController],
  providers: [HomeService],
})
export class HomeModule {}
