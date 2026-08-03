import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Índices de lectura pública en products.
 * ✅ products.is_active — existe: product.entity.ts @Column isActive / schema.sql
 * ✅ products.display_order — existe: product.entity.ts @Column displayOrder / schema.sql
 */
export class IndexProductsActiveOrder1754400000000
  implements MigrationInterface
{
  name = 'IndexProductsActiveOrder1754400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // ✅ products.is_active
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_products_is_active ON products(is_active)`,
    );
    // ✅ products.display_order
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_products_display_order ON products(display_order)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_products_display_order`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_products_is_active`);
  }
}
