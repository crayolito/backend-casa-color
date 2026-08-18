import 'dotenv/config';
import { DataSource, MigrationExecutor } from 'typeorm';

type Action = 'run' | 'show' | 'revert';

function parseAction(raw: string | undefined): Action {
  const action = (raw ?? 'run') as Action;
  if (action !== 'run' && action !== 'show' && action !== 'revert') {
    throw new Error(`Acción inválida: ${raw}. Usá run | show | revert`);
  }
  return action;
}

function createMigrationDataSource(): DataSource {
  return new DataSource({
    type: 'postgres',
    host: process.env.DATABASE_HOST,
    port: Number(process.env.DATABASE_PORT ?? 5432),
    username: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE_NAME,
    migrations: ['src/database/migrations/*.ts'],
    synchronize: false,
  });
}

async function main(): Promise<void> {
  const action = parseAction(process.argv[2]);
  const dataSource = createMigrationDataSource();
  await dataSource.initialize();
  try {
    const executor = new MigrationExecutor(dataSource);
    if (action === 'show') {
      const executed = await executor.getExecutedMigrations();
      const pending = await executor.getPendingMigrations();
      for (const migration of executed) {
        console.log(`[X] ${migration.name}`);
      }
      for (const migration of pending) {
        console.log(`[ ] ${migration.name}`);
      }
      console.log(
        pending.length === 0
          ? 'Al día: nada pendiente.'
          : `Pendientes: ${pending.length}.`,
      );
      return;
    }
    if (action === 'revert') {
      await dataSource.undoLastMigration();
      console.log('Revertida la última migración.');
      return;
    }
    const executed = await dataSource.runMigrations();
    if (executed.length === 0) {
      console.log('Nada pendiente.');
      return;
    }
    for (const migration of executed) {
      console.log(`Aplicada: ${migration.name}`);
    }
  } finally {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((err: unknown) => {
    console.error(err);
    process.exit(1);
  });
