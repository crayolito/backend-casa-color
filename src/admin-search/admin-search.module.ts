import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Catalog } from '../catalogs/entities/catalog.entity';
import { Category } from '../categories/entities/category.entity';
import { Product } from '../products/entities/product.entity';
import { AdminSearchController } from './admin-search.controller';
import { AdminSearchService } from './admin-search.service';

@Module({
  imports: [TypeOrmModule.forFeature([Product, Catalog, Category])],
  controllers: [AdminSearchController],
  providers: [AdminSearchService],
})
export class AdminSearchModule {}
