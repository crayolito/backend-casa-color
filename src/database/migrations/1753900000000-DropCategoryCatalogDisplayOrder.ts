import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Contract: quitar display_order de categories y catalogs (orden manual no deseado).
 * Orden de listados pasa a name ASC / id ASC.
 * ✅ categories.display_order — existía: Init + schema.sql
 * ✅ catalogs.display_order — existía: Init + schema.sql
 * (products.display_order se conserva)
 */
export class DropCategoryCatalogDisplayOrder1753900000000
  implements MigrationInterface
{
  name = 'DropCategoryCatalogDisplayOrder1753900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE categories
        DROP COLUMN IF EXISTS display_order
    `);
    await queryRunner.query(`
      ALTER TABLE catalogs
        DROP COLUMN IF EXISTS display_order
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE categories
        ADD COLUMN IF NOT EXISTS display_order INT NOT NULL DEFAULT 0
    `);
    await queryRunner.query(`
      ALTER TABLE catalogs
        ADD COLUMN IF NOT EXISTS display_order INT NOT NULL DEFAULT 0
    `);
  }
}
