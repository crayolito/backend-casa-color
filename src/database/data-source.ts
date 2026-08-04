import 'dotenv/config';
import { DataSource } from 'typeorm';
import { resolve } from 'path';

// En producción el contenedor corre desde dist/, no hay src/.
// Detectamos el entorno para apuntar a los archivos correctos.
const isProduction = process.env.NODE_ENV === 'production';
const entitiesPath = isProduction
  ? [resolve(__dirname, '../**/*.entity.js')]
  : ['src/**/*.entity.ts'];
const migrationsPath = isProduction
  ? [resolve(__dirname, './migrations/*.js')]
  : ['src/database/migrations/*.ts'];

export default new DataSource({
  type: 'postgres',
  host: process.env.DATABASE_HOST,
  port: Number(process.env.DATABASE_PORT ?? 5432),
  username: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME,
  entities: entitiesPath,
  migrations: migrationsPath,
  synchronize: false,
});
