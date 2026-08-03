/**
 * Pool de imágenes placeholder para productos importados sin imagen_principal_url.
 * Deuda: ampliar con URLs reales de Cloudinary (~5–10) para que sea realmente aleatorio.
 */
export const PRODUCT_IMAGE_POOL: readonly string[] = [
  '/img/img-auxiliar.jpg',
];

export function randomProductImage(
  random: () => number = Math.random,
): string {
  const index = Math.floor(random() * PRODUCT_IMAGE_POOL.length);
  return PRODUCT_IMAGE_POOL[index] ?? PRODUCT_IMAGE_POOL[0];
}
