/**
 * Seed grande de catálogo Casa Color (Bolivia).
 * Idempotente: UPSERT / skip por slug (categories, catalogs, products, color_cards)
 * o por name (branches). Re-ejecutable sin duplicar.
 *
 * Uso: npm run seed:catalogo
 */
import 'dotenv/config';
import dataSource from '../src/database/data-source';

type CategorySeed = {
  name: string;
  slug: string;
  description: string;
  description2?: string;
};

type CatalogSeed = {
  name: string;
  slug: string;
  description: string;
  pdfButtonLabel: string;
  brand: string;
};

type BranchSeed = {
  name: string;
  addressLines: string[];
  phone: string;
  email: string;
  hours: string[];
  lat: number;
  lng: number;
  sortOrder: number;
};

type ColorCardSeed = {
  titlePrefix: string;
  titleStrong: string;
  descriptionHtml: string;
  buttonLabel: string;
  sortOrder: number;
};

const CATEGORIES: CategorySeed[] = [
  {
    name: 'Pinturas Interiores',
    slug: 'pinturas-interiores',
    description:
      '<p>Látex y esmaltes para muros interiores en clima boliviano: altiplano, valles y trópico.</p>',
    description2:
      '<p>Rendimiento y lavabilidad para hogares y oficinas en La Paz, Cochabamba y Santa Cruz.</p>',
  },
  {
    name: 'Pinturas Exteriores',
    slug: 'pinturas-exteriores',
    description:
      '<p>Fachadas resistentes al sol altiplánico, lluvias y polvo de caminos.</p>',
  },
  {
    name: 'Esmaltes',
    slug: 'esmaltes',
    description:
      '<p>Esmaltes sintéticos y al agua para madera, metal y superficies de alto tránsito.</p>',
  },
  {
    name: 'Impermeabilizantes',
    slug: 'impermeabilizantes',
    description:
      '<p>Protección de techos, terrazas y muros contra filtraciones en temporada de lluvias.</p>',
  },
  {
    name: 'Adhesivos',
    slug: 'adhesivos',
    description:
      '<p>Pegamentos y adhesivos Trebol y líneas complementarias para obra y carpintería.</p>',
  },
  {
    name: 'Auxiliares',
    slug: 'auxiliares',
    description:
      '<p>Selladores, fijadores, diluyentes y herramientas para una aplicación profesional.</p>',
  },
  {
    name: 'Industriales',
    slug: 'industriales',
    description:
      '<p>Recubrimientos técnicos para plantas, talleres y estructuras metálicas.</p>',
  },
  {
    name: 'Automotrices',
    slug: 'automotrices',
    description:
      '<p>Pinturas y barnices para carrocería y retoques en talleres bolivianos.</p>',
  },
  {
    name: 'Maderas',
    slug: 'maderas',
    description:
      '<p>Barnices, tintes y protectores para muebles y aberturas de madera.</p>',
  },
  {
    name: 'Decoración',
    slug: 'decoracion',
    description:
      '<p>Efectos decorativos, texturas y acabados especiales para interiores.</p>',
  },
  {
    name: 'Imprimaciones',
    slug: 'imprimaciones',
    description:
      '<p>Fondos y primers para preparar soportes antes de la pintura de terminación.</p>',
  },
];

const BRANDS = ["Sur", "Trebol", "Bell's", 'Coral Bolivia', 'Sikkens'] as const;

const CATALOG_TEMPLATES: Array<{
  categorySlug: string;
  catalogs: Array<Omit<CatalogSeed, 'brand'> & { brand: (typeof BRANDS)[number] }>;
}> = [
  {
    categorySlug: 'pinturas-interiores',
    catalogs: [
      {
        name: 'Sur Látex Interior',
        slug: 'sur-latex-interior',
        brand: 'Sur',
        description:
          '<p>Catálogo Sur de látex lavable para muros interiores. Ideal para vivienda y comercio.</p>',
        pdfButtonLabel: 'Descargar catálogo Sur',
      },
      {
        name: "Bell's Mate Interior",
        slug: 'bells-mate-interior',
        brand: "Bell's",
        description:
          '<p>Línea mate Bell\'s con excelente cobertura y acabado uniforme.</p>',
        pdfButtonLabel: "Descargar PDF Bell's",
      },
      {
        name: 'Coral Bolivia Premium Interior',
        slug: 'coral-premium-interior',
        brand: 'Coral Bolivia',
        description:
          '<p>Gama premium Coral Bolivia para ambientes exigentes.</p>',
        pdfButtonLabel: 'Descargar Coral',
      },
    ],
  },
  {
    categorySlug: 'pinturas-exteriores',
    catalogs: [
      {
        name: 'Sur Fachadas',
        slug: 'sur-fachadas',
        brand: 'Sur',
        description: '<p>Protección UV y antihongos para fachadas en todo el país.</p>',
        pdfButtonLabel: 'Descargar Sur Fachadas',
      },
      {
        name: 'Sikkens Exterior',
        slug: 'sikkens-exterior',
        brand: 'Sikkens',
        description: '<p>Tecnología Sikkens para exteriores de alto desempeño.</p>',
        pdfButtonLabel: 'Descargar Sikkens',
      },
      {
        name: 'Coral Bolivia Exterior',
        slug: 'coral-exterior',
        brand: 'Coral Bolivia',
        description: '<p>Látex exterior Coral con resistencia a la intemperie.</p>',
        pdfButtonLabel: 'Descargar PDF',
      },
    ],
  },
  {
    categorySlug: 'esmaltes',
    catalogs: [
      {
        name: 'Sur Esmalte Sintético',
        slug: 'sur-esmalte-sintetico',
        brand: 'Sur',
        description: '<p>Esmaltes Sur brillantes y satinados para metal y madera.</p>',
        pdfButtonLabel: 'Descargar esmaltes Sur',
      },
      {
        name: "Bell's Esmalte al Agua",
        slug: 'bells-esmalte-agua',
        brand: "Bell's",
        description: '<p>Bajo olor, secado rápido, fácil limpieza.</p>',
        pdfButtonLabel: "Descargar Bell's",
      },
      {
        name: 'Sikkens Esmaltes',
        slug: 'sikkens-esmaltes',
        brand: 'Sikkens',
        description: '<p>Acabados profesionales Sikkens para obra fina.</p>',
        pdfButtonLabel: 'Descargar PDF',
      },
    ],
  },
  {
    categorySlug: 'impermeabilizantes',
    catalogs: [
      {
        name: 'Sur Impermeabilizantes',
        slug: 'sur-impermeabilizantes',
        brand: 'Sur',
        description: '<p>Membranas y pinturas impermeabilizantes Sur.</p>',
        pdfButtonLabel: 'Descargar catálogo',
      },
      {
        name: 'Coral Techos',
        slug: 'coral-techos',
        brand: 'Coral Bolivia',
        description: '<p>Sistemas Coral para techos y terrazas.</p>',
        pdfButtonLabel: 'Descargar Coral Techos',
      },
      {
        name: 'Trebol Selladores',
        slug: 'trebol-selladores',
        brand: 'Trebol',
        description: '<p>Selladores y masillas Trebol para juntas y filtraciones.</p>',
        pdfButtonLabel: 'Descargar Trebol',
      },
    ],
  },
  {
    categorySlug: 'adhesivos',
    catalogs: [
      {
        name: 'Trebol Adhesivos Obra',
        slug: 'trebol-adhesivos-obra',
        brand: 'Trebol',
        description: '<p>Adhesivos Trebol para cerámica, PVC y carpintería.</p>',
        pdfButtonLabel: 'Descargar Trebol',
      },
      {
        name: 'Trebol Contacto',
        slug: 'trebol-contacto',
        brand: 'Trebol',
        description: '<p>Pegamento de contacto y líneas técnicas Trebol.</p>',
        pdfButtonLabel: 'Descargar PDF',
      },
      {
        name: 'Sur Adhesivos Complementarios',
        slug: 'sur-adhesivos',
        brand: 'Sur',
        description: '<p>Complementos Sur para fijación en obra.</p>',
        pdfButtonLabel: 'Descargar Sur',
      },
    ],
  },
  {
    categorySlug: 'auxiliares',
    catalogs: [
      {
        name: 'Sur Auxiliares',
        slug: 'sur-auxiliares',
        brand: 'Sur',
        description: '<p>Diluyentes, fijadores y selladores Sur.</p>',
        pdfButtonLabel: 'Descargar auxiliares',
      },
      {
        name: "Bell's Preparación",
        slug: 'bells-preparacion',
        brand: "Bell's",
        description: '<p>Productos Bell\'s para preparación de superficies.</p>',
        pdfButtonLabel: "Descargar Bell's",
      },
      {
        name: 'Coral Bolivia Auxiliares',
        slug: 'coral-auxiliares',
        brand: 'Coral Bolivia',
        description: '<p>Línea auxiliar Coral Bolivia.</p>',
        pdfButtonLabel: 'Descargar PDF',
      },
    ],
  },
  {
    categorySlug: 'industriales',
    catalogs: [
      {
        name: 'Sur Industrial',
        slug: 'sur-industrial',
        brand: 'Sur',
        description: '<p>Recubrimientos Sur para industria y minería.</p>',
        pdfButtonLabel: 'Descargar industrial',
      },
      {
        name: 'Sikkens Industrial',
        slug: 'sikkens-industrial',
        brand: 'Sikkens',
        description: '<p>Sistemas Sikkens de alto espesor y anticorrosivos.</p>',
        pdfButtonLabel: 'Descargar Sikkens',
      },
      {
        name: 'Coral Bolivia Industrial',
        slug: 'coral-industrial',
        brand: 'Coral Bolivia',
        description: '<p>Pinturas industriales Coral para mantenimiento.</p>',
        pdfButtonLabel: 'Descargar PDF',
      },
    ],
  },
  {
    categorySlug: 'automotrices',
    catalogs: [
      {
        name: 'Sur Automotriz',
        slug: 'sur-automotriz',
        brand: 'Sur',
        description: '<p>Pinturas Sur para carrocería y retoque.</p>',
        pdfButtonLabel: 'Descargar automotriz',
      },
      {
        name: "Bell's Automotriz",
        slug: 'bells-automotriz',
        brand: "Bell's",
        description: '<p>Línea Bell\'s para talleres mecánicos.</p>',
        pdfButtonLabel: "Descargar Bell's",
      },
      {
        name: 'Sikkens Automotriz',
        slug: 'sikkens-automotriz',
        brand: 'Sikkens',
        description: '<p>Acabados Sikkens para refinish.</p>',
        pdfButtonLabel: 'Descargar PDF',
      },
    ],
  },
  {
    categorySlug: 'maderas',
    catalogs: [
      {
        name: 'Sur Maderas',
        slug: 'sur-maderas',
        brand: 'Sur',
        description: '<p>Barnices y tintes Sur para mueblería boliviana.</p>',
        pdfButtonLabel: 'Descargar maderas',
      },
      {
        name: 'Sikkens Maderas',
        slug: 'sikkens-maderas',
        brand: 'Sikkens',
        description: '<p>Protectores Sikkens para exteriores de madera.</p>',
        pdfButtonLabel: 'Descargar Sikkens',
      },
      {
        name: 'Coral Bolivia Maderas',
        slug: 'coral-maderas',
        brand: 'Coral Bolivia',
        description: '<p>Barnices Coral para interiores y exteriores.</p>',
        pdfButtonLabel: 'Descargar PDF',
      },
    ],
  },
  {
    categorySlug: 'decoracion',
    catalogs: [
      {
        name: "Bell's Efectos",
        slug: 'bells-efectos',
        brand: "Bell's",
        description: '<p>Efectos decorativos Bell\'s: stucco, metálicos y texturas.</p>',
        pdfButtonLabel: "Descargar Bell's",
      },
      {
        name: 'Coral Bolivia Deco',
        slug: 'coral-deco',
        brand: 'Coral Bolivia',
        description: '<p>Tendencias decorativas Coral Bolivia.</p>',
        pdfButtonLabel: 'Descargar Deco',
      },
      {
        name: 'Sur Texturas',
        slug: 'sur-texturas',
        brand: 'Sur',
        description: '<p>Revestimientos texturados Sur.</p>',
        pdfButtonLabel: 'Descargar Sur',
      },
    ],
  },
  {
    categorySlug: 'imprimaciones',
    catalogs: [
      {
        name: 'Sur Imprimaciones',
        slug: 'sur-imprimaciones',
        brand: 'Sur',
        description: '<p>Fondos Sur para mampostería y metal.</p>',
        pdfButtonLabel: 'Descargar fondos',
      },
      {
        name: 'Sikkens Primers',
        slug: 'sikkens-primers',
        brand: 'Sikkens',
        description: '<p>Primers Sikkens de anclaje profesional.</p>',
        pdfButtonLabel: 'Descargar Sikkens',
      },
      {
        name: "Bell's Fondos",
        slug: 'bells-fondos',
        brand: "Bell's",
        description: '<p>Imprimaciones Bell\'s para obra rápida.</p>',
        pdfButtonLabel: "Descargar Bell's",
      },
    ],
  },
];

const PRODUCT_VARIANTS = [
  { suffix: 'Blanco', presentations: ['1 L', '4 L', '18 L'], finish: 'Mate', hex: '#F5F5F5' },
  { suffix: 'Hueso', presentations: ['1 L', '4 L', '10 L'], finish: 'Satinado', hex: '#F5F0E6' },
  { suffix: 'Gris Perla', presentations: ['1 L', '4 L'], finish: 'Mate', hex: '#C8C8C8' },
  { suffix: 'Terracota', presentations: ['1 L', '4 L', '18 L'], finish: 'Mate', hex: '#C45C26' },
  { suffix: 'Azul Altiplano', presentations: ['1 L', '4 L'], finish: 'Satinado', hex: '#3A5F8A' },
  { suffix: 'Verde Valle', presentations: ['1 L', '4 L', '10 L'], finish: 'Mate', hex: '#4A7C59' },
] as const;

const COLOR_CARDS: ColorCardSeed[] = [
  {
    titlePrefix: 'SUR',
    titleStrong: ' Carta 2026',
    descriptionHtml:
      '<p>Carta de color Sur con tonos pensados para la luz del altiplano y los valles bolivianos.</p>',
    buttonLabel: 'Descargar Carta Sur',
    sortOrder: 0,
  },
  {
    titlePrefix: 'TREBOL',
    titleStrong: ' Adhesivos',
    descriptionHtml:
      '<p>Guía rápida de adhesivos Trebol para obra, cerámica y carpintería.</p>',
    buttonLabel: 'Descargar Guía Trebol',
    sortOrder: 1,
  },
  {
    titlePrefix: "BELL'S",
    titleStrong: ' Interiores',
    descriptionHtml:
      '<p>Paleta Bell\'s para interiores residenciales y comerciales.</p>',
    buttonLabel: "Descargar Carta Bell's",
    sortOrder: 2,
  },
  {
    titlePrefix: 'CORAL',
    titleStrong: ' Bolivia',
    descriptionHtml:
      '<p>Carta Coral Bolivia con combinaciones recomendadas para fachadas.</p>',
    buttonLabel: 'Descargar Carta Coral',
    sortOrder: 3,
  },
  {
    titlePrefix: 'SIKKENS',
    titleStrong: ' Profesional',
    descriptionHtml:
      '<p>Selección Sikkens para especificadores y aplicadores profesionales.</p>',
    buttonLabel: 'Descargar Carta Sikkens',
    sortOrder: 4,
  },
  {
    titlePrefix: 'SUR',
    titleStrong: ' Exteriores',
    descriptionHtml:
      '<p>Tonos Sur de alta resistencia UV para fachadas en Santa Cruz y el oriente.</p>',
    buttonLabel: 'Descargar Exteriores Sur',
    sortOrder: 5,
  },
];

const BRANCHES: BranchSeed[] = [
  {
    name: 'Casa Color La Paz — Sopocachi',
    addressLines: [
      'Av. 6 de Agosto esq. Belisario Salinas',
      'Sopocachi, La Paz',
    ],
    phone: '+591 2 2421800',
    email: 'lapaz@casacolor.com.bo',
    hours: ['Lun–Vie 08:30–18:30', 'Sáb 09:00–13:00'],
    lat: -16.52,
    lng: -68.13,
    sortOrder: 0,
  },
  {
    name: 'Casa Color Santa Cruz — Equipetrol',
    addressLines: [
      'Av. San Martín, Equipetrol Norte',
      'Santa Cruz de la Sierra',
    ],
    phone: '+591 3 3432200',
    email: 'santacruz@casacolor.com.bo',
    hours: ['Lun–Vie 08:00–18:00', 'Sáb 08:30–12:30'],
    lat: -17.78,
    lng: -63.18,
    sortOrder: 1,
  },
  {
    name: 'Casa Color Cochabamba — Cala Cala',
    addressLines: ['Av. Melchor Pérez de Olguín', 'Cala Cala, Cochabamba'],
    phone: '+591 4 4451100',
    email: 'cochabamba@casacolor.com.bo',
    hours: ['Lun–Vie 08:30–18:00', 'Sáb 09:00–13:00'],
    lat: -17.39,
    lng: -66.16,
    sortOrder: 2,
  },
];

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

async function upsertCategory(c: CategorySeed): Promise<number> {
  const existing: Array<{ id: number }> = await dataSource.query(
    `SELECT id FROM categories WHERE slug = $1`,
    [c.slug],
  );
  if (existing.length > 0) {
    console.log(`Skip category (exists): ${c.slug}`);
    return existing[0].id;
  }
  const inserted: Array<{ id: number }> = await dataSource.query(
    `INSERT INTO categories (name, slug, description, description_2, image_url)
     VALUES ($1, $2, $3, $4, NULL)
     RETURNING id`,
    [c.name, c.slug, c.description, c.description2 ?? null],
  );
  console.log(`Created category: ${c.slug}`);
  return inserted[0].id;
}

async function upsertCatalog(
  categoryId: number,
  c: CatalogSeed,
): Promise<number> {
  const existing: Array<{ id: number }> = await dataSource.query(
    `SELECT id FROM catalogs WHERE slug = $1`,
    [c.slug],
  );
  if (existing.length > 0) {
    console.log(`Skip catalog (exists): ${c.slug}`);
    return existing[0].id;
  }
  const inserted: Array<{ id: number }> = await dataSource.query(
    `INSERT INTO catalogs
      (category_id, name, slug, description, image_url, pdf_url, pdf_button_label)
     VALUES ($1, $2, $3, $4, NULL, NULL, $5)
     RETURNING id`,
    [categoryId, c.name, c.slug, c.description, c.pdfButtonLabel],
  );
  console.log(`Created catalog: ${c.slug}`);
  return inserted[0].id;
}

async function upsertProduct(
  catalogId: number,
  brand: string,
  variant: (typeof PRODUCT_VARIANTS)[number],
  catalogSlug: string,
  index: number,
): Promise<void> {
  const title = `${brand} ${variant.suffix}`;
  const slug = slugify(`${catalogSlug}-${variant.suffix}-${index}`);

  const existing: Array<{ id: number }> = await dataSource.query(
    `SELECT id FROM products WHERE slug = $1`,
    [slug],
  );
  if (existing.length > 0) {
    return;
  }

  const description = `<p>${brand} ${variant.suffix}: acabado ${variant.finish.toLowerCase()} formulado para el mercado boliviano. Presentaciones: ${variant.presentations.join(', ')}.</p>`;

  const inserted: Array<{ id: number }> = await dataSource.query(
    `INSERT INTO products
      (catalog_id, title, slug, description, main_image_url, technical_sheet_url,
       is_active, display_order)
     VALUES ($1, $2, $3, $4, NULL, NULL, true, $5)
     RETURNING id`,
    [catalogId, title, slug, description, index],
  );
  const productId = inserted[0].id;

  await dataSource.query(
    `INSERT INTO product_catalogs (product_id, catalog_id) VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [productId, catalogId],
  );

  for (let i = 0; i < variant.presentations.length; i++) {
    await dataSource.query(
      `INSERT INTO product_presentations (product_id, value, display_order)
       VALUES ($1, $2, $3)`,
      [productId, variant.presentations[i], i],
    );
  }

  await dataSource.query(
    `INSERT INTO product_finishes (product_id, name, image_url, display_order)
     VALUES ($1, $2, NULL, 0)`,
    [productId, variant.finish],
  );

  await dataSource.query(
    `INSERT INTO product_colors (product_id, name, hex_code, image_url, display_order)
     VALUES ($1, $2, $3, NULL, 0)`,
    [productId, variant.suffix, variant.hex],
  );

  await dataSource.query(
    `INSERT INTO product_sections
      (product_id, title, icon, title_color, content, display_order)
     VALUES
      ($1, 'Usos', 'brush', '#DD3333',
       $2, 0),
      ($1, 'Aplicación', 'roller', NULL,
       $3, 1),
      ($1, 'Preparación del soporte', 'tools', NULL,
       $4, 2)`,
    [
      productId,
      `<p>Ideal para muros y cielorrasos en clima seco o húmedo de Bolivia. Compatible con ${brand}.</p>`,
      `<ul><li>Aplicar con rodillo o brocha en 2 manos.</li><li>Dejar secar 4 horas entre manos a 20 °C.</li><li>Diluir según ficha técnica del fabricante.</li></ul>`,
      `<p>Limpiar polvo y grasa. Corregir grietas. Aplicar imprimación si el soporte es nuevo o muy absorbente.</p>`,
    ],
  );
}

async function upsertColorCard(card: ColorCardSeed): Promise<void> {
  const key = `${card.titlePrefix}${card.titleStrong}`.trim();
  const existing: Array<{ id: number }> = await dataSource.query(
    `SELECT id FROM color_cards
     WHERE title_prefix = $1 AND title_strong = $2`,
    [card.titlePrefix, card.titleStrong],
  );
  if (existing.length > 0) {
    console.log(`Skip color card (exists): ${key}`);
    return;
  }
  await dataSource.query(
    `INSERT INTO color_cards
      (image_url, title_prefix, title_strong, description_html, button_label, pdf_url, sort_order)
     VALUES (NULL, $1, $2, $3, $4, NULL, $5)`,
    [
      card.titlePrefix,
      card.titleStrong,
      card.descriptionHtml,
      card.buttonLabel,
      card.sortOrder,
    ],
  );
  console.log(`Created color card: ${key}`);
}

async function upsertBranch(b: BranchSeed): Promise<void> {
  const existing: Array<{ id: number }> = await dataSource.query(
    `SELECT id FROM branches WHERE name = $1`,
    [b.name],
  );
  if (existing.length > 0) {
    console.log(`Skip branch (exists): ${b.name}`);
    return;
  }
  await dataSource.query(
    `INSERT INTO branches
      (name, address_lines, phone, email, hours, lat, lng, image_url, sort_order)
     VALUES ($1, $2::jsonb, $3, $4, $5::jsonb, $6, $7, NULL, $8)`,
    [
      b.name,
      JSON.stringify(b.addressLines),
      b.phone,
      b.email,
      JSON.stringify(b.hours),
      b.lat,
      b.lng,
      b.sortOrder,
    ],
  );
  console.log(`Created branch: ${b.name}`);
}

async function seedCatalogo(): Promise<void> {
  await dataSource.initialize();

  try {
    const categoryIds = new Map<string, number>();
    for (const cat of CATEGORIES) {
      const id = await upsertCategory(cat);
      categoryIds.set(cat.slug, id);
    }

    let productsCreated = 0;
    for (const group of CATALOG_TEMPLATES) {
      const categoryId = categoryIds.get(group.categorySlug);
      if (!categoryId) {
        throw new Error(`Missing category ${group.categorySlug}`);
      }
      for (const catalog of group.catalogs) {
        const catalogId = await upsertCatalog(categoryId, catalog);
        for (let i = 0; i < PRODUCT_VARIANTS.length; i++) {
          const before = await dataSource.query(
            `SELECT id FROM products WHERE slug = $1`,
            [slugify(`${catalog.slug}-${PRODUCT_VARIANTS[i].suffix}-${i}`)],
          );
          await upsertProduct(
            catalogId,
            catalog.brand,
            PRODUCT_VARIANTS[i],
            catalog.slug,
            i,
          );
          if (before.length === 0) productsCreated += 1;
        }
      }
    }

    for (const card of COLOR_CARDS) {
      await upsertColorCard(card);
    }

    for (const branch of BRANCHES) {
      await upsertBranch(branch);
    }

    const counts = await dataSource.query(`
      SELECT
        (SELECT COUNT(*)::int FROM categories) AS categories,
        (SELECT COUNT(*)::int FROM catalogs) AS catalogs,
        (SELECT COUNT(*)::int FROM products) AS products,
        (SELECT COUNT(*)::int FROM color_cards) AS color_cards,
        (SELECT COUNT(*)::int FROM branches) AS branches
    `);

    console.log('Catalog seed done.');
    console.log(`Products created this run: ${productsCreated}`);
    console.log('Totals:', counts[0]);
  } finally {
    await dataSource.destroy();
  }
}

seedCatalogo().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
