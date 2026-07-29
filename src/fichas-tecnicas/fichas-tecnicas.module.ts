import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Catalog } from '../catalogs/entities/catalog.entity';
import { Category } from '../categories/entities/category.entity';
import { Product } from '../products/entities/product.entity';
import { SiteSettingsModule } from '../site-settings/site-settings.module';
import { FichasTecnicasController } from './fichas-tecnicas.controller';
import { FichasTecnicasService } from './fichas-tecnicas.service';

@Module({
  imports: [
    SiteSettingsModule,
    TypeOrmModule.forFeature([Category, Catalog, Product]),
  ],
  controllers: [FichasTecnicasController],
  providers: [FichasTecnicasService],
  exports: [FichasTecnicasService],
})
export class FichasTecnicasModule {}
