/** Slugs separados por coma o punto y coma; dedupe preservando orden. */
export function splitSlugs(raw: string | null | undefined): string[] {
  if (!raw?.trim()) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(/[,;]/)) {
    const slug = part.trim();
    if (slug && !seen.has(slug)) {
      seen.add(slug);
      result.push(slug);
    }
  }
  return result;
}

/** Lista unificada de ids de categoría (principal + extras). */
export function unifiedCategoryIds(catalog: {
  categoryId: number | null;
  extraCategories?: { id: number }[];
}): number[] {
  const ids: number[] = [];
  if (catalog.categoryId != null && catalog.categoryId > 0) {
    ids.push(catalog.categoryId);
  }
  for (const extra of catalog.extraCategories ?? []) {
    if (!ids.includes(extra.id)) ids.push(extra.id);
  }
  return ids;
}

/** Lista unificada de ids de catálogo en producto (principal + M:N). */
export function unifiedCatalogIds(product: {
  catalogId: number | null;
  catalogs?: { id: number }[];
}): number[] {
  const ids: number[] = [];
  if (product.catalogId != null && product.catalogId > 0) {
    ids.push(product.catalogId);
  }
  for (const c of product.catalogs ?? []) {
    if (!ids.includes(c.id)) ids.push(c.id);
  }
  return ids;
}

export function primaryAndExtras(
  orderedIds: number[],
): { primaryId: number | null; extraIds: number[] } {
  if (orderedIds.length === 0) {
    return { primaryId: null, extraIds: [] };
  }
  return { primaryId: orderedIds[0], extraIds: orderedIds.slice(1) };
}

export function idsAfterRemoval(
  orderedIds: number[],
  removedId: number,
): number[] {
  return orderedIds.filter((id) => id !== removedId);
}
