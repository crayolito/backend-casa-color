import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Pinturas' })
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  name: string;

  @ApiPropertyOptional({
    description: 'Si se omite, se genera desde el name',
  })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  slug?: string;

  @ApiPropertyOptional({
    description: 'Descripción principal (HTML enriquecido)',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    description: 'Descripción secundaria (HTML enriquecido)',
  })
  @IsOptional()
  @IsString()
  description2?: string;

  @ApiPropertyOptional({
    description: 'Imagen de portada (hero /categoria/:slug)',
  })
  @IsOptional()
  @IsUrl({ require_tld: false })
  coverImageUrl?: string;

  @ApiPropertyOptional({
    description: 'Imagen de tarjeta (home + fichas técnicas)',
  })
  @IsOptional()
  @IsUrl({ require_tld: false })
  cardImageUrl?: string;

  @ApiPropertyOptional({
    description: 'Si false, oculta el hero de portada en /categoria/:slug',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  showCoverImage?: boolean;
}
