import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import dataSource from '../src/database/data-source';

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error(
      'ADMIN_EMAIL and ADMIN_PASSWORD must be set in the environment',
    );
  }
  if (password.length < 12) {
    throw new Error('ADMIN_PASSWORD must be at least 12 characters');
  }

  await dataSource.initialize();

  try {
    const existing = await dataSource.query(
      `SELECT id FROM admin_user WHERE email = $1`,
      [email.toLowerCase()],
    );

    if (existing.length > 0) {
      console.log(`Admin already exists: ${email}`);
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await dataSource.query(
      `INSERT INTO admin_user (email, password_hash) VALUES ($1, $2)`,
      [email.toLowerCase(), passwordHash],
    );
    console.log(`Admin created: ${email}`);
  } finally {
    await dataSource.destroy();
  }
}

seedAdmin().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
