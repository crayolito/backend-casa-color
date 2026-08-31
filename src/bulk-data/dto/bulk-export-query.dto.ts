import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString } from 'class-validator';

export class BulkExportQueryDto {
  /** Slugs separados por coma (filtra filas exportadas de la entidad). */
  @IsOptional()
  @IsString()
  slugs?: string;

  /** Catálogos y productos: categoría principal o adicional. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  categoryId?: number;

  /** Productos: catálogo (principal o M:N). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  catalogId?: number;
}

export interface BulkExportFilters {
  slugs?: string[];
  categoryId?: number;
  catalogId?: number;
}

export function parseBulkExportFilters(
  query: BulkExportQueryDto,
): BulkExportFilters {
  const raw = query.slugs
    ?.split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return {
    slugs: raw?.length ? raw : undefined,
    categoryId: query.categoryId,
    catalogId: query.catalogId,
  };
}
