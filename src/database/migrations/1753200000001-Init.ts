import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Réplica fiel de .cursor/skills/database/schema/schema.sql
 * Fuente de verdad: ese archivo. Esta migración la materializa en PG.
 * Idempotente contra DB legacy (IF NOT EXISTS).
 */
export class Init1753200000001 implements MigrationInterface {
  name = 'Init1753200000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // ✅ admin_user — existe: schema.sql L13-18
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS admin_user (
        id            SERIAL PRIMARY KEY,
        email         VARCHAR(150) NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    // ✅ categories — existe: schema.sql L23-32
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id            SERIAL PRIMARY KEY,
        name          VARCHAR(150) NOT NULL,
        slug          VARCHAR(160) NOT NULL UNIQUE,
        description   TEXT,
        image_url     TEXT,
        display_order INT NOT NULL DEFAULT 0,
        created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    // ✅ catalogs — existe: schema.sql L34-45
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS catalogs (
        id            SERIAL PRIMARY KEY,
        category_id   INT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
        name          VARCHAR(150) NOT NULL,
        slug          VARCHAR(160) NOT NULL UNIQUE,
        description   TEXT,
        image_url     TEXT,
        display_order INT NOT NULL DEFAULT 0,
        created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_catalogs_category ON catalogs(category_id)`,
    );

    // ✅ products — existe: schema.sql L47-60
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS products (
        id                  SERIAL PRIMARY KEY,
        catalog_id          INT NOT NULL REFERENCES catalogs(id) ON DELETE CASCADE,
        title               VARCHAR(200) NOT NULL,
        slug                VARCHAR(220) NOT NULL UNIQUE,
        description         TEXT,
        main_image_url      TEXT,
        technical_sheet_url TEXT,
        is_active           BOOLEAN NOT NULL DEFAULT true,
        display_order       INT NOT NULL DEFAULT 0,
        created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_products_catalog ON products(catalog_id)`,
    );

    // ✅ product_presentations — existe: schema.sql L66-71
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS product_presentations (
        id            SERIAL PRIMARY KEY,
        product_id    INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        value         VARCHAR(100) NOT NULL,
        display_order INT NOT NULL DEFAULT 0
      )
    `);

    // ✅ product_finishes — existe: schema.sql L73-79
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS product_finishes (
        id            SERIAL PRIMARY KEY,
        product_id    INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        name          VARCHAR(100) NOT NULL,
        image_url     TEXT,
        display_order INT NOT NULL DEFAULT 0
      )
    `);

    // ✅ product_colors — existe: schema.sql L81-88
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS product_colors (
        id            SERIAL PRIMARY KEY,
        product_id    INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        name          VARCHAR(100) NOT NULL,
        hex_code      VARCHAR(7),
        image_url     TEXT,
        display_order INT NOT NULL DEFAULT 0
      )
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_pp_product ON product_presentations(product_id)`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_pf_product ON product_finishes(product_id)`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_pc_product ON product_colors(product_id)`,
    );

    // ✅ product_sections — existe: schema.sql L109-119
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS product_sections (
        id            SERIAL PRIMARY KEY,
        product_id    INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        title         VARCHAR(150) NOT NULL,
        icon          VARCHAR(100),
        content       JSONB NOT NULL DEFAULT '[]'::jsonb,
        display_order INT NOT NULL DEFAULT 0,
        created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_sections_product ON product_sections(product_id)`,
    );

    // ✅ site_settings — existe: schema.sql L126-130
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS site_settings (
        key        VARCHAR(100) PRIMARY KEY,
        value      JSONB NOT NULL DEFAULT '{}'::jsonb,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS site_settings`);
    await queryRunner.query(`DROP TABLE IF EXISTS product_sections`);
    await queryRunner.query(`DROP TABLE IF EXISTS product_colors`);
    await queryRunner.query(`DROP TABLE IF EXISTS product_finishes`);
    await queryRunner.query(`DROP TABLE IF EXISTS product_presentations`);
    await queryRunner.query(`DROP TABLE IF EXISTS products`);
    await queryRunner.query(`DROP TABLE IF EXISTS catalogs`);
    await queryRunner.query(`DROP TABLE IF EXISTS categories`);
    await queryRunner.query(`DROP TABLE IF EXISTS admin_user`);
  }
}
