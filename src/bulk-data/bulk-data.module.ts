import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module';
import { CatalogsModule } from '../catalogs/catalogs.module';
import { ProductsModule } from '../products/products.module';
import { BulkDataController } from './bulk-data.controller';
import { BulkDataService } from './bulk-data.service';

@Module({
  imports: [CategoriesModule, CatalogsModule, ProductsModule],
  controllers: [BulkDataController],
  providers: [BulkDataService],
})
export class BulkDataModule {}
