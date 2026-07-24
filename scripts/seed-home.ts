import 'dotenv/config';
import dataSource from '../src/database/data-source';
import {
  DEFAULT_HOME_BANNER,
  DEFAULT_HOME_CATEGORIES,
  DEFAULT_HOME_FIND_PRODUCT,
  DEFAULT_HOME_FLOATING,
  DEFAULT_HOME_FOOTER,
  DEFAULT_HOME_HEADER,
  DEFAULT_HOME_NAV,
  HOME_SETTING_KEYS,
} from '../src/home/home.defaults';

const DEFAULTS: Record<(typeof HOME_SETTING_KEYS)[number], object> = {
  'home.header': DEFAULT_HOME_HEADER,
  'home.banner': DEFAULT_HOME_BANNER,
  'home.find-product': DEFAULT_HOME_FIND_PRODUCT,
  'home.categories': DEFAULT_HOME_CATEGORIES,
  'home.footer': DEFAULT_HOME_FOOTER,
  'home.floating': DEFAULT_HOME_FLOATING,
  'home.nav': DEFAULT_HOME_NAV,
};

async function seedHome() {
  await dataSource.initialize();

  try {
    const categories: Array<{ id: number; name: string }> =
      await dataSource.query(
        `SELECT id, name FROM categories ORDER BY display_order ASC, id ASC LIMIT 4`,
      );

    if (categories.length > 0) {
      DEFAULTS['home.categories'] = {
        title: 'Nuestras categorías',
        items: categories.map((c, index) => ({
          categoryId: c.id,
          displayOrder: index,
          description:
            c.name === 'Decoración'
              ? 'Línea Deco es un mundo de color. Una riqueza de colores que nos inspiran y deleitan.'
              : c.name === 'Industria'
                ? 'La línea Tecno aporta soluciones al profesional, con productos de calidad y garantizados.'
                : c.name === 'Arte'
                  ? 'Línea Art es la gama más completa de productos para la ornamentación y el arte del mercado.'
                  : undefined,
        })),
      };
    }

    for (const key of HOME_SETTING_KEYS) {
      const existing = await dataSource.query(
        `SELECT key FROM site_settings WHERE key = $1`,
        [key],
      );
      if (existing.length > 0) {
        console.log(`Skip (exists): ${key}`);
        continue;
      }
      await dataSource.query(
        `INSERT INTO site_settings (key, value) VALUES ($1, $2::jsonb)`,
        [key, JSON.stringify(DEFAULTS[key])],
      );
      console.log(`Created: ${key}`);
    }

    console.log('Home seed done.');
  } finally {
    await dataSource.destroy();
  }
}

seedHome().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
