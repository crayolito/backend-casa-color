import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateColorCardDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ require_tld: false })
  imageUrl?: string;

  @ApiProperty({ example: 'Cartas de' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  titlePrefix: string;

  @ApiProperty({ example: 'Color' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  titleStrong: string;

  @ApiPropertyOptional({ description: 'HTML de descripción (sanitizado en cliente)' })
  @IsOptional()
  @IsString()
  descriptionHtml?: string;

  @ApiPropertyOptional({
    example: 'Descargar',
    description: 'Texto del botón de descarga',
  })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  buttonLabel?: string;

  @ApiPropertyOptional({ description: 'URL del PDF descargable' })
  @IsOptional()
  @IsUrl({ require_tld: false })
  pdfUrl?: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
