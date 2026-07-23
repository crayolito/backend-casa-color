import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Expand: tabla catalog_categories (M:N catálogo ↔ categorías adicionales).
 * catalogs.category_id sigue siendo la categoría principal (no se toca).
 * ✅ catalogs(id) — existe: schema.sql / Init migration
 * ✅ categories(id) — existe: schema.sql / Init migration
 */
export class AddCatalogCategories1753600000000 implements MigrationInterface {
  name = 'AddCatalogCategories1753600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // ✅ catalog_categories — nueva; FKs a catalogs(id) y categories(id) verificadas
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS catalog_categories (
        catalog_id  INT NOT NULL REFERENCES catalogs(id) ON DELETE CASCADE,
        category_id INT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
        PRIMARY KEY (catalog_id, category_id)
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_catalog_categories_catalog ON catalog_categories(catalog_id)`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_catalog_categories_category ON catalog_categories(category_id)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS catalog_categories`);
  }
}
