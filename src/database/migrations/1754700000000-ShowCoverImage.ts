import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Toggle para ocultar el hero de portada en categoría y catálogo.
 * ✅ categories — existe: schema.sql / Init / CategoryCoverAndCardImages
 * ✅ catalogs — existe: schema.sql / Init
 */
export class ShowCoverImage1754700000000 implements MigrationInterface {
  name = 'ShowCoverImage1754700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // ✅ show_cover_image — columna nueva en categories
    await queryRunner.query(`
      ALTER TABLE categories
        ADD COLUMN IF NOT EXISTS show_cover_image BOOLEAN NOT NULL DEFAULT true
    `);
    // ✅ show_cover_image — columna nueva en catalogs
    await queryRunner.query(`
      ALTER TABLE catalogs
        ADD COLUMN IF NOT EXISTS show_cover_image BOOLEAN NOT NULL DEFAULT true
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE catalogs
        DROP COLUMN IF EXISTS show_cover_image
    `);
    await queryRunner.query(`
      ALTER TABLE categories
        DROP COLUMN IF EXISTS show_cover_image
    `);
  }
}
