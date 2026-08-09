import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Flexibiliza las relaciones obligatorias:
 * - Un catálogo puede existir sin categoría principal (category_id NULL).
 * - Un producto puede existir sin catálogo (catalog_id NULL).
 * ✅ catalogs.category_id — existe: catalog.entity.ts, @Column name 'category_id'
 * ✅ products.catalog_id — existe: product.entity.ts, @Column name 'catalog_id'
 */
export class NullableCategoryAndCatalog1754600000000
  implements MigrationInterface
{
  name = 'NullableCategoryAndCatalog1754600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // En PostgreSQL DROP NOT NULL es idempotente: re-correr no falla.
    await queryRunner.query(`
      ALTER TABLE catalogs
        ALTER COLUMN category_id DROP NOT NULL
    `);
    await queryRunner.query(`
      ALTER TABLE products
        ALTER COLUMN catalog_id DROP NOT NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE products
        ALTER COLUMN catalog_id SET NOT NULL
    `);
    await queryRunner.query(`
      ALTER TABLE catalogs
        ALTER COLUMN category_id SET NOT NULL
    `);
  }
}
