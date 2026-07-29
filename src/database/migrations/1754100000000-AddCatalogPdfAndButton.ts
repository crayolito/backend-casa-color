import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * PDF descargable y label del botón a nivel catálogo (web pública /catalogos).
 * ✅ catalogs — existe: schema.sql / Init
 * ✅ pdf_url, pdf_button_label — columnas nuevas
 */
export class AddCatalogPdfAndButton1754100000000
  implements MigrationInterface
{
  name = 'AddCatalogPdfAndButton1754100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // ✅ catalogs.pdf_url — columna nueva
    await queryRunner.query(`
      ALTER TABLE catalogs
        ADD COLUMN IF NOT EXISTS pdf_url TEXT
    `);
    // ✅ catalogs.pdf_button_label — columna nueva con default
    await queryRunner.query(`
      ALTER TABLE catalogs
        ADD COLUMN IF NOT EXISTS pdf_button_label VARCHAR(50) NOT NULL DEFAULT 'Descargar PDF'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE catalogs
        DROP COLUMN IF EXISTS pdf_button_label
    `);
    await queryRunner.query(`
      ALTER TABLE catalogs
        DROP COLUMN IF EXISTS pdf_url
    `);
  }
}
