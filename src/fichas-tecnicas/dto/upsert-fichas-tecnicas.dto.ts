import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class FichasTecnicasCategoryDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  categoryId: number;

  @ApiPropertyOptional({
    nullable: true,
    example: 'https://res.cloudinary.com/…/home/linea-deco.jpg',
    description: 'Ignorado: se toma la imagen de la categoría',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  imageUrl?: string | null;

  @ApiPropertyOptional({
    example: 'Línea Deco',
    description: 'Ignorado: se toma el nombre de la categoría',
  })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  label?: string;
}

export class UpsertFichasTecnicasDto {
  @ApiPropertyOptional({
    nullable: true,
    example: 'https://res.cloudinary.com/…/home/fichas-hero.jpg',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  heroImageUrl?: string | null;

  @ApiProperty({ example: 'Fichas Técnicas' })
  @IsString()
  @MaxLength(200)
  heading: string;

  @ApiProperty({ type: [FichasTecnicasCategoryDto], minItems: 3, maxItems: 4 })
  @IsArray()
  @ArrayMinSize(3)
  @ArrayMaxSize(4)
  @ValidateNested({ each: true })
  @Type(() => FichasTecnicasCategoryDto)
  categories: FichasTecnicasCategoryDto[];
}
