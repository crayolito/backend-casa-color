import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Expand:
 * - product_catalogs (M:N producto ↔ catálogos)
 * - product_sections.title_color
 * - product_sections.content jsonb → text HTML
 *
 * ✅ products(id), catalogs(id) — existen: Init / schema.sql
 * ✅ products.catalog_id — existe; se backfill a product_catalogs
 * ✅ product_sections.content — existe como jsonb; se convierte a HTML text
 */
export class ProductCatalogsAndSectionHtml1753800000000
  implements MigrationInterface
{
  name = 'ProductCatalogsAndSectionHtml1753800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS product_catalogs (
        product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        catalog_id INT NOT NULL REFERENCES catalogs(id) ON DELETE CASCADE,
        PRIMARY KEY (product_id, catalog_id)
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_product_catalogs_product ON product_catalogs(product_id)`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_product_catalogs_catalog ON product_catalogs(catalog_id)`,
    );

    await queryRunner.query(`
      INSERT INTO product_catalogs (product_id, catalog_id)
      SELECT p.id, p.catalog_id
      FROM products p
      WHERE p.catalog_id IS NOT NULL
      ON CONFLICT DO NOTHING
    `);

    await queryRunner.query(`
      ALTER TABLE product_sections
      ADD COLUMN IF NOT EXISTS title_color VARCHAR(7)
    `);

    // Convert jsonb blocks → HTML text via temp column (idempotent if already text)
    const colType = await queryRunner.query(`
      SELECT data_type
      FROM information_schema.columns
      WHERE table_name = 'product_sections' AND column_name = 'content'
    `);
    const dataType = colType?.[0]?.data_type as string | undefined;

    if (dataType === 'jsonb') {
      await queryRunner.query(`
        ALTER TABLE product_sections
        ADD COLUMN IF NOT EXISTS content_html TEXT
      `);

      const rows: Array<{ id: number; content: unknown }> =
        await queryRunner.query(`SELECT id, content FROM product_sections`);

      for (const row of rows) {
        const html = blocksToHtml(row.content);
        await queryRunner.query(
          `UPDATE product_sections SET content_html = $1 WHERE id = $2`,
          [html, row.id],
        );
      }

      await queryRunner.query(
        `ALTER TABLE product_sections DROP COLUMN content`,
      );
      await queryRunner.query(
        `ALTER TABLE product_sections RENAME COLUMN content_html TO content`,
      );
      await queryRunner.query(`
        ALTER TABLE product_sections
        ALTER COLUMN content SET DEFAULT '',
        ALTER COLUMN content SET NOT NULL
      `);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const colType = await queryRunner.query(`
      SELECT data_type
      FROM information_schema.columns
      WHERE table_name = 'product_sections' AND column_name = 'content'
    `);
    const dataType = colType?.[0]?.data_type as string | undefined;

    if (dataType === 'text') {
      await queryRunner.query(`
        ALTER TABLE product_sections
        ADD COLUMN IF NOT EXISTS content_json jsonb NOT NULL DEFAULT '[]'::jsonb
      `);
      await queryRunner.query(`
        UPDATE product_sections
        SET content_json = CASE
          WHEN content IS NULL OR content = '' THEN '[]'::jsonb
          ELSE jsonb_build_array(jsonb_build_object('type', 'paragraph', 'text', content))
        END
      `);
      await queryRunner.query(
        `ALTER TABLE product_sections DROP COLUMN content`,
      );
      await queryRunner.query(
        `ALTER TABLE product_sections RENAME COLUMN content_json TO content`,
      );
    }

    await queryRunner.query(
      `ALTER TABLE product_sections DROP COLUMN IF EXISTS title_color`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS product_catalogs`);
  }
}

type Block =
  | { type: 'heading' | 'paragraph'; text?: string }
  | { type: 'list'; items?: string[] };

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function inlineMdToHtml(text: string): string {
  const escaped = escapeHtml(text);
  return escaped
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

function blocksToHtml(raw: unknown): string {
  if (typeof raw === 'string') return raw;
  if (!Array.isArray(raw)) return '';
  const parts: string[] = [];
  for (const block of raw as Block[]) {
    if (!block || typeof block !== 'object') continue;
    if (block.type === 'heading') {
      parts.push(`<h2>${inlineMdToHtml(block.text ?? '')}</h2>`);
    } else if (block.type === 'paragraph') {
      parts.push(`<p>${inlineMdToHtml(block.text ?? '')}</p>`);
    } else if (block.type === 'list') {
      const items = (block.items ?? [])
        .map((i) => `<li>${inlineMdToHtml(i)}</li>`)
        .join('');
      parts.push(`<ul>${items}</ul>`);
    }
  }
  return parts.join('');
}
