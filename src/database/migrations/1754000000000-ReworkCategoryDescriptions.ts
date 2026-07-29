import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Reemplaza short_description (texto plano, máx 150) por description_2 (TEXT HTML).
 * description (TEXT) se conserva como descripción principal.
 * ✅ categories — existe: schema.sql / Init + AddCategoryShortDescription
 * ✅ short_description — existe: AddCategoryShortDescription1753700000000
 */
export class ReworkCategoryDescriptions1754000000000
  implements MigrationInterface
{
  name = 'ReworkCategoryDescriptions1754000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // ✅ description_2 — columna nueva en categories
    await queryRunner.query(`
      ALTER TABLE categories
        ADD COLUMN IF NOT EXISTS description_2 TEXT
    `);
    // ✅ short_description — existe: AddCategoryShortDescription1753700000000
    await queryRunner.query(`
      ALTER TABLE categories
        DROP COLUMN IF EXISTS short_description
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE categories
        ADD COLUMN IF NOT EXISTS short_description VARCHAR(150)
    `);
    await queryRunner.query(`
      ALTER TABLE categories
        DROP COLUMN IF EXISTS description_2
    `);
  }
}
