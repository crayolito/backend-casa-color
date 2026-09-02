import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class CreateCatalogDto {
  @ApiPropertyOptional({
    description: 'Categoría principal. Opcional: un catálogo puede existir sin categoría.',
    nullable: true,
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsInt()
  @Min(1)
  categoryId?: number | null;

  @ApiProperty({ example: 'Látex Interior' })
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(160)
  slug?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ require_tld: false })
  imageUrl?: string;

  @ApiPropertyOptional({
    description: 'Si false, oculta el hero de portada en /catalogo/:slug',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  showCoverImage?: boolean;

  @ApiPropertyOptional({ description: 'URL del PDF descargable del catálogo' })
  @IsOptional()
  @IsUrl({ require_tld: false })
  pdfUrl?: string;

  @ApiPropertyOptional({
    example: 'Descargar PDF',
    description: 'Texto del botón de descarga en la web pública',
  })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  pdfButtonLabel?: string;

  @ApiPropertyOptional({
    description:
      'IDs de categorías adicionales (no incluye la principal). Max 20.',
    type: [Number],
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsInt({ each: true })
  @Min(1, { each: true })
  extraCategoryIds?: number[];
}
