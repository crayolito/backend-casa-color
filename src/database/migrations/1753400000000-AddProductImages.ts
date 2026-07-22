import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Expand: tabla product_images (1 principal + galería).
 * products.main_image_url queda deprecada (no se borra — expand-contract).
 * ✅ products(id) — existe: schema.sql / Init migration
 */
export class AddProductImages1753400000000 implements MigrationInterface {
  name = 'AddProductImages1753400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // ✅ product_images — nueva; FK a products(id) verificada en Init
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS product_images (
        id            SERIAL PRIMARY KEY,
        product_id    INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        url           TEXT NOT NULL,
        public_id     VARCHAR(255) NOT NULL,
        is_main       BOOLEAN NOT NULL DEFAULT false,
        display_order INT NOT NULL DEFAULT 0,
        created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_pi_product ON product_images(product_id)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS product_images`);
  }
}
