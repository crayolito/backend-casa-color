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
  /** Catálogos: portada del catálogo (header ES imagen_url o EN ImageUrl). */
  ImageUrl: 'imagen_url',
  imagen_url: 'imagen_url',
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
  MainImageUrl: 'imagenes',
  imagen_principal_url: 'imagenes',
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
    'IMPORTACION DE CATEGORIAS - Casa Color',
    '',
    'PASO 1 DE 3 (hace esto primero)',
    'Crea las categorias antes de importar catalogos o productos.',
    'Despues usa la plantilla de Catalogos (paso 2) y luego Productos (paso 3).',
    '',
    'COMANDOS EN MASA (columna comando)',
    '  NEW: crear categoria nueva (el slug no debe existir). Requiere nombre.',
    '  MERGE: crear si no existe o actualizar si existe (valor por defecto si dejas vacio).',
    '  UPDATE: actualizar una categoria que ya existe.',
    '  DELETE: eliminar categoria (CASCADE: borra catalogos y productos hijos).',
    '  IGNORE: omitir la fila.',
    '',
    'COMO SE LLENA CADA COLUMNA',
    '  comando: NEW, MERGE, UPDATE, DELETE o IGNORE.',
    '  slug: identificador unico, sin espacios, en minusculas. Ej: pinturas-interiores',
    '  nombre: nombre visible en la web.',
    '  descripcion: texto enriquecido (ver seccion Descripciones abajo).',
    '  descripcion_2: segunda descripcion enriquecida (opcional).',
    '  imagen_portada_url: imagen hero de la pagina de categoria (opcional).',
    '  imagen_tarjeta_url: imagen en home y fichas (opcional).',
    '',
    'DESCRIPCIONES (columnas descripcion y descripcion_2)',
    '  Acepta HTML como en el admin: <p>, <strong>, <em>, <ul><li>, etc.',
    '  Tambien podes usar negrita/cursiva directo en Excel; se convierte a HTML al importar.',
    '  Ej HTML: <p>Linea <strong>lavable</strong> para muros y cielorrasos.</p>',
    '',
    'EJEMPLOS TIENDA DE PINTURAS (copia en la hoja Categorias)',
    '  Crear:    NEW | pinturas-interiores | Pinturas de interior | <p>Linea <strong>lavable</strong>...</p>',
    '  Actualizar: UPDATE | pinturas-interiores | Pinturas de interior | <p>Texto nuevo</p>',
    '  Borrar:   DELETE | pinturas-interiores | (resto vacio)',
    '',
    'La fila de ejemplo en la hoja usa IGNORE para que no se importe si subis la plantilla tal cual.',
    'Limites: maximo 5000 filas y 10 MB por archivo.',
  ],
  catalogs: [
    'IMPORTACION DE CATALOGOS - Casa Color',
    '',
    'PASO 2 DE 3',
    'Primero importa categorias (plantilla Categorias, paso 1).',
    'Cada fila referencia la categoria padre por slug en categoria_slug.',
    '',
    'COMANDOS EN MASA (columna comando)',
    '  NEW: crear catalogo nuevo. Requiere nombre y categoria_slug (debe existir).',
    '  MERGE: crear si no existe o actualizar si existe (valor por defecto).',
    '  UPDATE: actualizar catalogo existente por slug.',
    '  DELETE: eliminar catalogo (CASCADE: borra productos hijos).',
    '  IGNORE: omitir la fila.',
    '',
    'COMO SE LLENA CADA COLUMNA',
    '  comando: NEW, MERGE, UPDATE, DELETE o IGNORE.',
    '  slug: identificador unico. Ej: latex-interior',
    '  nombre: nombre visible. Ej: Latex interior',
    '  categoria_slug: slug de la categoria principal. Ej: pinturas-interiores',
    '  categorias_extra_slugs: slugs adicionales separados por coma (opcional).',
    '  descripcion: texto enriquecido (HTML o formato Excel).',
    '  imagen_url: portada del catalogo (opcional).',
    '  pdf_url: enlace al PDF del catalogo (opcional).',
    '  pdf_boton: texto del boton de descarga. Ej: Ver catalogo PDF',
    '',
    'DESCRIPCIONES (columna descripcion)',
    '  Acepta HTML como en el admin: <p>, <strong>, <em>, listas.',
    '  Tambien negrita/cursiva de Excel; se convierte a HTML al importar.',
    '  Ej: <p>Pintura <strong>acrílica</strong> para muros interiores.</p>',
    '',
    'EJEMPLOS TIENDA DE PINTURAS (copia en la hoja Catalogos)',
    '  Crear:    NEW | latex-interior | Latex interior | pinturas-interiores | | <p>Alta cubritura</p>',
    '  Actualizar: UPDATE | latex-interior | Latex interior premium | pinturas-interiores',
    '  Borrar:   DELETE | latex-interior | (resto vacio)',
    '',
    'La fila de ejemplo usa IGNORE. Limites: 5000 filas y 10 MB.',
  ],
  products: [
    'IMPORTACION DE PRODUCTOS - Casa Color',
    '',
    'PASO 3 DE 3',
    'Primero categorias (paso 1) y catalogos (paso 2).',
    'El catalogo referenciado en catalogo_nombres debe existir.',
    '',
    'COMANDOS EN MASA (columna comando)',
    '  NEW: crear producto nuevo.',
    '  MERGE: crear si no existe o actualizar si existe (valor por defecto).',
    '  UPDATE: actualizar producto existente.',
    '  DELETE: eliminar producto.',
    '  IGNORE: omitir la fila.',
    '',
    'COMO SE LLENA CADA COLUMNA',
    '  slug: identificador unico. Ej: latex-blanco-4l',
    '  titulo: nombre visible. Ej: Latex blanco 4 L',
    '  catalogo_nombres: nombres de catalogos separados por coma; el primero es el principal.',
    '    Ej: Latex interior,Promociones',
    '  descripcion: texto enriquecido (HTML o formato Excel).',
    '  imagenes: URLs de fotos del producto separadas por coma (opcional).',
    '    La primera URL es la imagen principal; el resto es galeria.',
    '    Tambien podes usar numeros 1 a 10 de la guia visual del admin.',
    '    Ej URLs: https://.../principal.jpg,https://.../detalle.jpg',
    '    Ej numeros: 1,5',
    '    Al crear sin imagenes se asigna una imagen auxiliar automaticamente.',
    '  ficha_tecnica_url: enlace PDF ficha tecnica (opcional).',
    '  activo: TRUE o FALSE (tambien SI/NO).',
    '  orden: numero entero (0 o mas). Menor = aparece antes.',
    '',
    'DESCRIPCIONES (columna descripcion)',
    '  Acepta HTML como en el admin: <p>, <strong>, <em>, listas.',
    '  Tambien negrita/cursiva de Excel; se convierte a HTML al importar.',
    '  Ej: <p>Pintura <strong>lavable</strong> de secado rapido.</p>',
    '',
    'SECCIONES (columna secciones)',
    '  Formato: titulo|numero_icono|color|contenido_html',
    '  Icono 1 a 10 segun guia visual del admin. Color opcional (ej. #ff4b3c).',
    '  Ej: Usos|5|#ff4b3c|<p>Ideal para dormitorios y living</p>',
    '  Varias secciones separadas por punto y coma (;).',
    '',
    'OTROS',
    '  presentaciones: separadas por coma. Ej: 1 L,4 L,20 L',
    '  acabados: separados por punto y coma. Ej: Mate;Satinado;Brilloso',
    '  colores: nombre|#hex separados por punto y coma. Ej: Blanco|#FFFFFF;Gris|#808080',
    '  Celda con valor reemplaza la coleccion; vacia = no se modifica.',
    '',
    'EJEMPLOS TIENDA DE PINTURAS (copia en la hoja Productos)',
    '  Crear:    NEW | latex-blanco-4l | Latex blanco 4 L | Latex interior | <p>Acabado <strong>mate</strong></p>',
    '  Actualizar: UPDATE | latex-blanco-4l | Latex blanco 4 L premium | Latex interior',
    '  Borrar:   DELETE | latex-blanco-4l | (resto vacio)',
    '',
    'La fila de ejemplo usa IGNORE. Limites: 5000 filas y 10 MB.',
  ],
};

export const EXAMPLE_ROWS: Record<BulkEntity, readonly string[]> = {
  categories: [
    'IGNORE',
    'pinturas-interiores',
    'Pinturas de interior',
    '<p>Linea <strong>lavable</strong> para muros y cielorrasos.</p>',
    '<p>Ideal para <em>hogares</em> y oficinas.</p>',
    '',
    '',
  ],
  catalogs: [
    'IGNORE',
    'latex-interior',
    'Latex interior',
    'pinturas-interiores',
    '',
    '<p>Pintura <strong>acrílica</strong> de alta cubritura para interiores.</p>',
    '',
    '',
    'Ver catalogo PDF',
  ],
  products: [
    'IGNORE',
    'latex-blanco-4l',
    'Latex blanco 4 L',
    'Latex interior',
    '<p>Pintura <strong>lavable</strong> de secado rapido. Acabado mate.</p>',
    '',
    'TRUE',
    '0',
    '1 L,4 L,20 L',
    'Mate;Satinado',
    'Blanco|#FFFFFF;Gris perla|#C0C0C0',
    'Usos|5|#ff4b3c|<p>Ideal para dormitorios, living y pasillos.</p>;Presentacion|2|<p>Balde de 4 litros rendidor.</p>',
    '1,5',
  ],
};

/** 10 MB */
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_ROWS = 5000;
export const BATCH_SIZE = 50;

/**
 * Imágenes de producto (íconos) disponibles para la guía visual del import.
 * Las columnas `secciones` e `imagenes` aceptan el número de posición (1-based)
 * referenciando estas rutas. En `imagenes`, la primera URL o número es la principal.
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
