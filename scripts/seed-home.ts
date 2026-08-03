/**
 * Seed de home. Idempotente con UPSERT forzado en footer/nav/floating
 * (corrige datos españoles previos) y skip en el resto si ya existen.
 *
 * Uso: npm run seed:home
 */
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

/** Keys que se sobrescriben siempre (migración de contenido BO). */
const FORCE_UPSERT_KEYS = new Set([
  'home.footer',
  'home.floating',
  'home.nav',
]);

const DEFAULTS: Record<(typeof HOME_SETTING_KEYS)[number], object> = {
  'home.header': DEFAULT_HOME_HEADER,
  'home.banner': DEFAULT_HOME_BANNER,
  'home.find-product': DEFAULT_HOME_FIND_PRODUCT,
  'home.categories': DEFAULT_HOME_CATEGORIES,
  'home.footer': DEFAULT_HOME_FOOTER,
  'home.floating': DEFAULT_HOME_FLOATING,
  'home.nav': DEFAULT_HOME_NAV,
};

async function upsertSetting(key: string, value: object): Promise<void> {
  await dataSource.query(
    `INSERT INTO site_settings (key, value, updated_at)
     VALUES ($1, $2::jsonb, now())
     ON CONFLICT (key) DO UPDATE
       SET value = EXCLUDED.value, updated_at = now()`,
    [key, JSON.stringify(value)],
  );
}

async function seedHome() {
  await dataSource.initialize();

  try {
    const categories: Array<{ id: number; name: string; slug: string }> =
      await dataSource.query(
        `SELECT id, name, slug FROM categories ORDER BY id ASC LIMIT 8`,
      );

    if (categories.length > 0) {
      DEFAULTS['home.categories'] = {
        title: 'Nuestras categorías',
        items: categories.slice(0, 4).map((c, index) => ({
          categoryId: c.id,
          displayOrder: index,
          description:
            c.slug === 'pinturas-interiores' || c.name.includes('Interior')
              ? 'Látex y acabados para muros interiores en todo Bolivia.'
              : c.slug === 'pinturas-exteriores' || c.name.includes('Exterior')
                ? 'Fachadas resistentes al sol altiplánico y la humedad.'
                : c.slug === 'esmaltes' || c.name.includes('Esmalte')
                  ? 'Esmaltes sintéticos y al agua para metal y madera.'
                  : `Línea ${c.name} con productos de calidad profesional.`,
        })),
      };

      const navChildren = categories.slice(0, 6).map((c, i) => ({
        id: `nav-prod-${c.slug}`,
        label: c.name.toUpperCase(),
        destination: {
          type: 'category' as const,
          slug: c.slug,
          name: c.name,
        },
        sortHint: i,
      }));

      DEFAULTS['home.nav'] = {
        items: [
          {
            id: 'nav-productos',
            label: 'PRODUCTOS',
            children: navChildren.map(({ sortHint: _s, ...rest }) => rest),
          },
          {
            id: 'nav-catalogos',
            label: 'CATÁLOGOS',
            destination: {
              type: 'page',
              slug: 'catalogos',
              name: 'Catálogos',
            },
            children: [],
          },
          {
            id: 'nav-docs',
            label: 'DOCUMENTACIÓN',
            children: [
              {
                id: 'nav-docs-cartas',
                label: 'CARTAS DE COLOR',
                destination: {
                  type: 'page',
                  slug: 'cartas-de-color',
                  name: 'Cartas de color',
                },
              },
              {
                id: 'nav-docs-fichas',
                label: 'FICHAS TÉCNICAS',
                destination: {
                  type: 'page',
                  slug: 'fichas-tecnicas',
                  name: 'Fichas técnicas',
                },
              },
            ],
          },
          {
            id: 'nav-empresa',
            label: 'EMPRESA',
            destination: { type: 'page', slug: 'empresa', name: 'Empresa' },
            children: [],
          },
          {
            id: 'nav-contacto',
            label: 'CONTACTO',
            destination: { type: 'page', slug: 'contacto', name: 'Contacto' },
            children: [],
          },
        ],
      };
    }

    for (const key of HOME_SETTING_KEYS) {
      const existing = await dataSource.query(
        `SELECT key FROM site_settings WHERE key = $1`,
        [key],
      );

      if (existing.length > 0 && !FORCE_UPSERT_KEYS.has(key)) {
        console.log(`Skip (exists): ${key}`);
        continue;
      }

      await upsertSetting(key, DEFAULTS[key]);
      console.log(
        existing.length > 0 ? `Updated: ${key}` : `Created: ${key}`,
      );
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
