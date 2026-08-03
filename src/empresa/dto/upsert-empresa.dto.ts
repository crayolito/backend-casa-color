import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class EmpresaHeroDto {
  @ApiPropertyOptional({ example: 'https://res.cloudinary.com/…/empresa-hero.jpg' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  imageUrl?: string;
}

export class EmpresaSectionDto {
  @ApiProperty({ example: 'sec-historia' })
  @IsString()
  @MaxLength(80)
  id: string;

  @ApiProperty({ example: 'Nuestra historia' })
  @IsString()
  @MaxLength(200)
  title: string;

  @ApiPropertyOptional({ example: '#dd3333' })
  @IsOptional()
  @IsString()
  @Matches(/^$|^#[0-9A-Fa-f]{6}$/)
  titleColor?: string;

  @ApiProperty({ example: '<p>Texto de la sección</p>' })
  @IsString()
  @MaxLength(50_000)
  descriptionHtml: string;

  @ApiPropertyOptional({ example: 'https://res.cloudinary.com/…/large.jpg' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  largeImageUrl?: string;

  @ApiPropertyOptional({ example: 'https://res.cloudinary.com/…/side.jpg' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  sideImageUrl?: string;

  @ApiProperty({ example: 0 })
  @IsInt()
  @Min(0)
  sortOrder: number;
}

export class UpsertEmpresaDto {
  @ApiProperty({ type: EmpresaHeroDto })
  @ValidateNested()
  @Type(() => EmpresaHeroDto)
  hero: EmpresaHeroDto;

  @ApiProperty({ type: [EmpresaSectionDto], minItems: 1, maxItems: 5 })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(5)
  @ValidateNested({ each: true })
  @Type(() => EmpresaSectionDto)
  sections: EmpresaSectionDto[];
}
