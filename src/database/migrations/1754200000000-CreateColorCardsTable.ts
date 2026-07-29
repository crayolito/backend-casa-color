import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Expand: tabla color_cards (cartas de color dinámicas).
 * ✅ color_cards — tabla nueva (no existe en Init / schema previo)
 */
export class CreateColorCardsTable1754200000000 implements MigrationInterface {
  name = 'CreateColorCardsTable1754200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // ✅ color_cards — tabla nueva
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS color_cards (
        id                SERIAL PRIMARY KEY,
        image_url         TEXT,
        title_prefix      VARCHAR(100) NOT NULL,
        title_strong      VARCHAR(100) NOT NULL,
        description_html  TEXT,
        button_label      VARCHAR(100) NOT NULL DEFAULT 'Descargar',
        pdf_url           TEXT,
        sort_order        INT NOT NULL DEFAULT 0,
        created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    // ✅ color_cards.sort_order — columna de la tabla nueva
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_color_cards_sort_order ON color_cards(sort_order)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS color_cards`);
  }
}
