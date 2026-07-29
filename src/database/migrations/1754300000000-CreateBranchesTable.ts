import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Expand: tabla branches (sucursales de la página Contacto).
 * ✅ branches — tabla nueva (no existe en Init / schema previo)
 */
export class CreateBranchesTable1754300000000 implements MigrationInterface {
  name = 'CreateBranchesTable1754300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // ✅ branches — tabla nueva
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS branches (
        id              SERIAL PRIMARY KEY,
        name            VARCHAR(150) NOT NULL,
        address_lines   JSONB NOT NULL DEFAULT '[]'::jsonb,
        phone           VARCHAR(50) NOT NULL,
        email           VARCHAR(150) NOT NULL,
        hours           JSONB NOT NULL DEFAULT '[]'::jsonb,
        lat             DOUBLE PRECISION NOT NULL,
        lng             DOUBLE PRECISION NOT NULL,
        image_url       TEXT,
        sort_order      INT NOT NULL DEFAULT 0,
        created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    // ✅ branches.sort_order — columna de la tabla nueva
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_branches_sort_order ON branches(sort_order)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS branches`);
  }
}
