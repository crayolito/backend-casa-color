import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class HomeCategoryItemDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  categoryId: number;

  @ApiProperty({ default: 0 })
  @IsInt()
  @Min(0)
  displayOrder: number;

  /** Descripción 1 específica del home (override). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  /** Descripción 2 específica del home (override). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description2?: string;

  /** Imagen específica del home (legacy, ignorada al resolver: se usa cardImageUrl). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  imageUrl?: string;
}

export class HomeCategoriesDto {
  @ApiProperty({ example: 'Nuestras categorías' })
  @IsString()
  @MaxLength(200)
  title: string;

  @ApiProperty({ type: [HomeCategoryItemDto] })
  @IsArray()
  @ArrayMaxSize(4)
  @ValidateNested({ each: true })
  @Type(() => HomeCategoryItemDto)
  items: HomeCategoryItemDto[];
}
