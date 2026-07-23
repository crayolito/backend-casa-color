import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Expand: categories.short_description para listados/cards.
 * description (TEXT) se conserva para el detalle.
 * ✅ categories — existe: schema.sql / Init migration
 */
export class AddCategoryShortDescription1753700000000
  implements MigrationInterface
{
  name = 'AddCategoryShortDescription1753700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // ✅ short_description — columna nueva en categories
    await queryRunner.query(`
      ALTER TABLE categories
        ADD COLUMN IF NOT EXISTS short_description VARCHAR(150)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE categories
        DROP COLUMN IF EXISTS short_description
    `);
  }
}
