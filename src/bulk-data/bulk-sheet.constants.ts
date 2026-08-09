/** Entidad expuesta en rutas admin/bulk-data/:entity */
export const BULK_ENTITIES = ['categories', 'catalogs', 'products'] as const;
export type BulkEntity = (typeof BULK_ENTITIES)[number];

/** Nombre interno de hoja (legacy multi-hoja + resultado import) */
export const SHEET_NAMES = ['Categories', 'Catalogs', 'Products'] as const;
export type SheetName = (typeof SHEET_NAMES)[number];

export const ENTITY_TO_SHEET: Record<BulkEntity, SheetName> = {
  categories: 'Categories',
  catalogs: 'Catalogs',
  products: 'Products',
};

export const SHEET_TO_ENTITY: Record<SheetName, BulkEntity> = {
  Categories: 'categories',
  Catalogs: 'catalogs',
  Products: 'products',
};

/** Nombres de hoja de datos en plantillas v2 (español) */
export const DATA_SHEET_NAMES_ES: Record<BulkEntity, string> = {
  categories: 'Categorias',
  catalogs: 'Catalogos',
  products: 'Productos',
};

export const LEEME_SHEET_NAME = 'LEEME';

/** Headers legacy EN (multi-hoja) */
export const CATEGORY_HEADERS_EN = [
  'Command',
  'Slug',
  'Name',
  'Description',
  'Description2',
  'CoverImageUrl',
  'CardImageUrl',
] as const;

export const CATALOG_HEADERS_EN = [
  'Command',
  'Slug',
  'Name',
  'CategorySlug',
  'Description',
  'ImageUrl',
  'PdfUrl',
  'PdfButtonLabel',
  'ExtraCategorySlugs',
] as const;

export const PRODUCT_HEADERS_EN = [
  'Command',
  'Slug',
  'Title',
  'CatalogSlug',
  'Description',
  'MainImageUrl',
  'TechnicalSheetUrl',
  'IsActive',
  'DisplayOrder',
  'Presentations',
  'Finishes',
  'Colors',
  'Sections',
  'ImageUrls',
] as const;

/** Headers v2 ES (plantilla/export por entidad) */
export const CATEGORY_HEADERS_ES = [
  'comando',
  'slug',
  'nombre',
  'descripcion',
  'descripcion_2',
  'imagen_portada_url',
  'imagen_tarjeta_url',
] as const;

export const CATALOG_HEADERS_ES = [
  'comando',
  'slug',
  'nombre',
  'categoria_slug',
  'categorias_extra_slugs',
  'descripcion',
  'imagen_url',
  'pdf_url',
  'pdf_boton',
] as const;

export const PRODUCT_HEADERS_ES = [
  'comando',
  'slug',
  'titulo',
  'catalogo_nombres',
  'descripcion',
  'imagen_principal_url',
  'ficha_tecnica_url',
  'activo',
  'orden',
  'presentaciones',
  'acabados',
  'colores',
  'secciones',
  'imagenes',
] as const;

export const HEADERS_BY_SHEET: Record<SheetName, readonly string[]> = {
  Categories: CATEGORY_HEADERS_EN,
  Catalogs: CATALOG_HEADERS_EN,
  Products: PRODUCT_HEADERS_EN,
};

export const HEADERS_BY_ENTITY: Record<BulkEntity, readonly string[]> = {
  categories: CATEGORY_HEADERS_ES,
  catalogs: CATALOG_HEADERS_ES,
  products: PRODUCT_HEADERS_ES,
};

/** Alias EN (y variantes) → clave canónica ES usada en el parser */
export const HEADER_ALIASES: Record<string, string> = {
  Command: 'comando',
  comando: 'comando',
  Slug: 'slug',
  slug: 'slug',
  Name: 'nombre',
  nombre: 'nombre',
  Description: 'descripcion',
  descripcion: 'descripcion',
  Description2: 'descripcion_2',
  descripcion_2: 'descripcion_2',
  CoverImageUrl: 'imagen_portada_url',
  imagen_portada_url: 'imagen_portada_url',
  CardImageUrl: 'imagen_tarjeta_url',
  imagen_tarjeta_url: 'imagen_tarjeta_url',
  /** Legacy: imagen única → tarjeta */
  ImageUrl: 'imagen_tarjeta_url',
  imagen_url: 'imagen_tarjeta_url',
  CategorySlug: 'categoria_slug',
  categoria_slug: 'categoria_slug',
  ExtraCategorySlugs: 'categorias_extra_slugs',
  categorias_extra_slugs: 'categorias_extra_slugs',
  PdfUrl: 'pdf_url',
  pdf_url: 'pdf_url',
  PdfButtonLabel: 'pdf_boton',
  pdf_boton: 'pdf_boton',
  Title: 'titulo',
  titulo: 'titulo',
  /** Catálogos: acepta slugs legacy o nombres legibles (v3). */
  CatalogSlug: 'catalogo_nombres',
  catalogo_slugs: 'catalogo_nombres',
  catalogo_nombres: 'catalogo_nombres',
  CatalogName: 'catalogo_nombres',
  catalogo: 'catalogo_nombres',
  MainImageUrl: 'imagen_principal_url',
  imagen_principal_url: 'imagen_principal_url',
  TechnicalSheetUrl: 'ficha_tecnica_url',
  ficha_tecnica_url: 'ficha_tecnica_url',
  IsActive: 'activo',
  activo: 'activo',
  DisplayOrder: 'orden',
  orden: 'orden',
  Presentations: 'presentaciones',
  presentaciones: 'presentaciones',
  Finishes: 'acabados',
  acabados: 'acabados',
  Colors: 'colores',
  colores: 'colores',
  Sections: 'secciones',
  secciones: 'secciones',
  ImageUrls: 'imagenes',
  imagenes_urls: 'imagenes',
  imagenes: 'imagenes',
};

export const ALLOWED_CANONICAL_BY_SHEET: Record<SheetName, Set<string>> = {
  Categories: new Set(
    CATEGORY_HEADERS_EN.map((h) => HEADER_ALIASES[h] ?? h),
  ),
  Catalogs: new Set(CATALOG_HEADERS_EN.map((h) => HEADER_ALIASES[h] ?? h)),
  Products: new Set(PRODUCT_HEADERS_EN.map((h) => HEADER_ALIASES[h] ?? h)),
};

export const ALLOWED_CANONICAL_BY_ENTITY: Record<BulkEntity, Set<string>> = {
  categories: new Set(CATEGORY_HEADERS_ES),
  catalogs: new Set(CATALOG_HEADERS_ES),
  products: new Set(PRODUCT_HEADERS_ES),
};

export const TEMPLATE_FILENAMES: Record<BulkEntity, string> = {
  categories: 'plantilla-categorias.xlsx',
  catalogs: 'plantilla-catalogos.xlsx',
  products: 'plantilla-productos.xlsx',
};

export const EXPORT_FILENAMES: Record<BulkEntity, string> = {
  categories: 'export-categorias.xlsx',
  catalogs: 'export-catalogos.xlsx',
  products: 'export-productos.xlsx',
};

export const LEEME_CONTENT: Record<BulkEntity, string[]> = {
  categories: [
    'IMPORTACIÓN DE CATEGORÍAS — Casa Color',
    '',
    'Comandos (columna comando):',
    '  NEW    — Crear categoría nueva (slug no debe existir). Requiere nombre.',
    '  MERGE  — Crear si no existe, actualizar si existe (valor por defecto).',
    '  UPDATE — Actualizar categoría existente por slug.',
    '  DELETE — Eliminar categoría (CASCADE: borra catálogos y productos hijos).',
    '  IGNORE — Omitir la fila (útil para filas de ejemplo).',
    '',
    'Límites: máximo 5000 filas y 10 MB por archivo.',
    'Imágenes: imagen_portada_url (hero de /categoria) e imagen_tarjeta_url (home + fichas).',
    '  Legacy imagen_url se interpreta como tarjeta.',
    'La fila de ejemplo usa IGNORE para que no se importe si subís la plantilla tal cual.',
  ],
  catalogs: [
    'IMPORTACIÓN DE CATÁLOGOS — Casa Color',
    '',
    'Comandos (columna comando):',
    '  NEW    — Crear catálogo nuevo. Requiere nombre y categoria_slug (debe existir).',
    '  MERGE  — Crear si no existe, actualizar si existe (valor por defecto).',
    '  UPDATE — Actualizar catálogo existente por slug.',
    '  DELETE — Eliminar catálogo (CASCADE: borra productos hijos).',
    '  IGNORE — Omitir la fila.',
    '',
    'categoria_slug: slug de la categoría principal (obligatorio en NEW/MERGE crear).',
    'categorias_extra_slugs: slugs adicionales separados por coma.',
    '',
    'Límites: máximo 5000 filas y 10 MB por archivo.',
  ],
  products: [
    'IMPORTACIÓN DE PRODUCTOS — Casa Color',
    '',
    'Cada fila de esta hoja es un producto. Elegí el comando en la primera columna:',
    '  NEW    — Crear un producto nuevo.',
    '  MERGE  — Crear si no existe, actualizar si existe (es el valor por defecto).',
    '  UPDATE — Actualizar un producto existente.',
    '  DELETE — Eliminar un producto.',
    '  IGNORE — Omitir la fila (útil para filas de ejemplo).',
    '',
    'Cómo se llena cada columna:',
    '  slug — Identificador único del producto (sin espacios, en minúsculas).',
    '    Ej: latex-interior',
    '  titulo — Nombre visible del producto.',
    '  catálogos — Nombres de catálogos separados por coma; el primero es el principal.',
    '    Ej: Catálogo de pinturas,Promociones',
    '  descripcion — Texto libre (opcional).',
    '  imagen_principal_url — Enlace de la imagen principal (opcional). Si queda vacía',
    '    al crear, el sistema asigna una imagen automática; después la cambiás en el admin.',
    '  ficha_tecnica_url — Enlace del PDF de ficha técnica (opcional).',
    '  activo — TRUE o FALSE (también SI/NO). TRUE muestra el producto en la web.',
    '  orden — Número entero (0 o más). Cuanto menor, antes aparece.',
    '',
    'Secciones (columna secciones):',
    '  Cada sección va con el formato: titulo|número_de_ícono|color|contenido',
    '  El número de ícono es el de la guía visual (1 a 10). El color es opcional',
    '  (ej. #ff4b3c). El contenido es HTML:',
    '    Ej: Usos|5|#ff4b3c|<p>Ideal para interiores</p>',
    '    Ej sin color: Descripción|1|<p>Pintura acrílica de alto rendimiento</p>',
    '  Varias secciones van separadas por punto y coma (;) y un solo producto',
    '  no debería repetir el mismo ícono dos veces.',
    '',
    'Imágenes del producto (columna imagenes):',
    '  Puede llevar URLs separadas por coma (la primera es la principal),',
    '  o números de la guía visual (1 a 10) para usar un ícono de producto:',
    '    Ej con URLs: https://…/foto1.jpg,https://…/foto2.jpg',
    '    Ej con números: 1,5',
    '  Si la dejás vacía, la imagen principal se asigna automáticamente.',
    '',
    'Otros detalles:',
    '  presentaciones — separadas por coma. Ej: 1 L,4 L,20 L',
    '  acabados — separados por punto y coma. Ej: Mate;Satinado;Brilloso',
    '  colores — nombre|#hex separados por punto y coma. Ej: Blanco|#FFFFFF;Negro|#000000',
    '  Una celda con valor reemplaza la colección; vacía = no se modifica.',
    '',
    'Límites: máximo 5000 filas y 10 MB por archivo.',
    'La fila de ejemplo usa IGNORE para que no se importe si subís la plantilla tal cual.',
  ],
};

export const EXAMPLE_ROWS: Record<BulkEntity, readonly string[]> = {
  categories: [
    'IGNORE',
    'ejemplo-categoria',
    'Categoría de ejemplo',
    'Descripción breve',
    'Segunda descripción',
    'https://ejemplo.com/portada.jpg',
    'https://ejemplo.com/tarjeta.jpg',
  ],
  catalogs: [
    'IGNORE',
    'ejemplo-catalogo',
    'Catálogo de ejemplo',
    'slug-categoria-padre',
    'otra-categoria',
    'Descripción del catálogo',
    'https://ejemplo.com/portada.jpg',
    'https://ejemplo.com/catalogo.pdf',
    'Ver PDF',
  ],
  products: [
    'IGNORE',
    'ejemplo-producto',
    'Producto de ejemplo',
    'Catálogo de ejemplo,Promociones',
    'Descripción del producto',
    '',
    'https://ejemplo.com/ficha.pdf',
    'TRUE',
    '0',
    '1 L,4 L,20 L',
    'Mate;Satinado',
    'Blanco|#FFFFFF;Negro|#000000',
    '1|Usos|#ff4b3c|<p>Ideal para interiores</p>;2|Presentación|<p>Presentación en balde</p>',
    '1,5',
  ],
};

/** 10 MB */
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_ROWS = 5000;
export const BATCH_SIZE = 50;

/**
 * Imágenes de producto (íconos) disponibles para la guía visual del import.
 * Las columnas `secciones` y `imagenes` aceptan el número de posición (1-based)
 * referenciando estas rutas; también se usan como auxiliares al crear productos
 * sin imagen_principal_url.
 */
export const PRODUCT_ICON_IMAGES: readonly string[] = [
  '/img/productos/icono-descripcion-100px.png',
  '/img/productos/icono-presentacion-100px.png',
  '/img/productos/icono-acabados-100px.png',
  '/img/productos/icono-color-100px.png',
  '/img/productos/icono-usos-100px.png',
  '/img/productos/icono-preparacion-100px.png',
  '/img/productos/icono-conservacion-100px.png',
  '/img/productos/icono-aplicacion-100px.png',
  '/img/productos/icono-caracteristicas-100px.png',
  '/img/productos/icono-seguridad-100px.png',
] as const;

export function productIconByNumber(n: number): string | undefined {
  return PRODUCT_ICON_IMAGES[n - 1];
}

export function productIconNumber(path: string): number {
  const index = PRODUCT_ICON_IMAGES.indexOf(path);
  return index >= 0 ? index + 1 : 0;
}

export const XLSX_MIME =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export const XLSX_EXTENSION = '.xlsx';
