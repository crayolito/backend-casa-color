import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Orphan semantics: borrar categoría/catálogo no elimina hijos.
 * ✅ catalogs.category_id — existe: catalog.entity.ts
 * ✅ products.catalog_id — existe: product.entity.ts
 * Join tables conservan CASCADE solo en la fila M:N.
 */
export class OrphanCategoryCatalogDeletes1754800000000
  implements MigrationInterface
{
  name = 'OrphanCategoryCatalogDeletes1754800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE catalogs
        DROP CONSTRAINT IF EXISTS catalogs_category_id_fkey
    `);
    await queryRunner.query(`
      ALTER TABLE catalogs
        ADD CONSTRAINT catalogs_category_id_fkey
        FOREIGN KEY (category_id) REFERENCES categories(id)
        ON DELETE SET NULL
    `);

    await queryRunner.query(`
      ALTER TABLE products
        DROP CONSTRAINT IF EXISTS products_catalog_id_fkey
    `);
    await queryRunner.query(`
      ALTER TABLE products
        ADD CONSTRAINT products_catalog_id_fkey
        FOREIGN KEY (catalog_id) REFERENCES catalogs(id)
        ON DELETE SET NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE products
        DROP CONSTRAINT IF EXISTS products_catalog_id_fkey
    `);
    await queryRunner.query(`
      ALTER TABLE products
        ADD CONSTRAINT products_catalog_id_fkey
        FOREIGN KEY (catalog_id) REFERENCES catalogs(id)
        ON DELETE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE catalogs
        DROP CONSTRAINT IF EXISTS catalogs_category_id_fkey
    `);
    await queryRunner.query(`
      ALTER TABLE catalogs
        ADD CONSTRAINT catalogs_category_id_fkey
        FOREIGN KEY (category_id) REFERENCES categories(id)
        ON DELETE CASCADE
    `);
  }
}
