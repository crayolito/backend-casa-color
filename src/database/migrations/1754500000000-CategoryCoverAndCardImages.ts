import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Separa categories.image_url en portada (cover) + tarjeta (card).
 * ✅ categories — existe: schema.sql / Init
 * ✅ image_url — existe: Init categories
 * Backfill: image_url → card_image_url (uso actual: home/fichas logos).
 * cover_image_url nace null; la página de categoría hace fallback a card.
 */
export class CategoryCoverAndCardImages1754500000000
  implements MigrationInterface
{
  name = 'CategoryCoverAndCardImages1754500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // ✅ cover_image_url — columna nueva en categories
    await queryRunner.query(`
      ALTER TABLE categories
        ADD COLUMN IF NOT EXISTS cover_image_url TEXT
    `);
    // ✅ card_image_url — columna nueva en categories
    await queryRunner.query(`
      ALTER TABLE categories
        ADD COLUMN IF NOT EXISTS card_image_url TEXT
    `);
    // ✅ image_url — existe: Init; backfill solo donde card aún vacío
    await queryRunner.query(`
      UPDATE categories
         SET card_image_url = image_url
       WHERE card_image_url IS NULL
         AND image_url IS NOT NULL
    `);
    // Contract: image_url ya no se usa (deploy full-stack coordinado)
    await queryRunner.query(`
      ALTER TABLE categories
        DROP COLUMN IF EXISTS image_url
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE categories
        ADD COLUMN IF NOT EXISTS image_url TEXT
    `);
    await queryRunner.query(`
      UPDATE categories
         SET image_url = card_image_url
       WHERE image_url IS NULL
         AND card_image_url IS NOT NULL
    `);
    await queryRunner.query(`
      ALTER TABLE categories
        DROP COLUMN IF EXISTS cover_image_url
    `);
    await queryRunner.query(`
      ALTER TABLE categories
        DROP COLUMN IF EXISTS card_image_url
    `);
  }
}
