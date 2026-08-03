import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AdminSearchModule } from './admin-search/admin-search.module';
import { AuthModule } from './auth/auth.module';
import { BulkDataModule } from './bulk-data/bulk-data.module';
import { CatalogsModule } from './catalogs/catalogs.module';
import { CategoriesModule } from './categories/categories.module';
import { BranchesModule } from './branches/branches.module';
import { ColorCardsModule } from './color-cards/color-cards.module';
import { ContactoModule } from './contacto/contacto.module';
import { CorrelationIdMiddleware } from './common/middleware/correlation-id.middleware';
import { validateEnv } from './config/env.validation';
import { DatabaseModule } from './database/database.module';
import { EmpresaModule } from './empresa/empresa.module';
import { CatalogosPageModule } from './catalogos-page/catalogos-page.module';
import { CartasPageModule } from './cartas-page/cartas-page.module';
import { FichasTecnicasModule } from './fichas-tecnicas/fichas-tecnicas.module';
import { HealthModule } from './health/health.module';
import { HomeModule } from './home/home.module';
import { ProductsModule } from './products/products.module';
import { SiteSettingsModule } from './site-settings/site-settings.module';
import { UploadsModule } from './uploads/uploads.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: 60_000,
        limit: 100,
      },
    ]),
    DatabaseModule,
    HealthModule,
    AuthModule,
    AdminSearchModule,
    CategoriesModule,
    CatalogsModule,
    ColorCardsModule,
    BranchesModule,
    ContactoModule,
    EmpresaModule,
    CatalogosPageModule,
    CartasPageModule,
    FichasTecnicasModule,
    ProductsModule,
    BulkDataModule,
    SiteSettingsModule,
    HomeModule,
    UploadsModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(CorrelationIdMiddleware).forRoutes('*');
  }
}
