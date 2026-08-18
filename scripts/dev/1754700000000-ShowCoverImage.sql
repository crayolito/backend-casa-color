-- Aplicación independiente (dev / consola SQL) de ShowCoverImage1754700000000.
-- Equivale a src/database/migrations/1754700000000-ShowCoverImage.ts
-- Idempotente: se puede re-correr si TypeORM ya la registró.
--
-- ✅ categories.show_cover_image — schema.sql / CategoryCoverAndCardImages
-- ✅ catalogs.show_cover_image — schema.sql / Init
--
-- Uso (con túnel SSH al puente de Dokploy):
--   psql "host=127.0.0.1 port=15432 user=postgres dbname=postgres" -f scripts/dev/1754700000000-ShowCoverImage.sql
-- O: npm run migration:run:dev  (TypeORM + túnel)

ALTER TABLE categories
  ADD COLUMN IF NOT EXISTS show_cover_image BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE catalogs
  ADD COLUMN IF NOT EXISTS show_cover_image BOOLEAN NOT NULL DEFAULT true;

INSERT INTO migrations (timestamp, name)
SELECT 1754700000000, 'ShowCoverImage1754700000000'
WHERE NOT EXISTS (
  SELECT 1 FROM migrations WHERE name = 'ShowCoverImage1754700000000'
);
