import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class PresentationInputDto {
  @ApiProperty({ example: '1 Litro' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  value: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;
}

export class FinishInputDto {
  @ApiProperty({ example: 'Mate' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ require_tld: false })
  imageUrl?: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;
}

export class ColorInputDto {
  @ApiProperty({ example: 'Blanco Hueso' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ example: '#F5F5DC' })
  @IsOptional()
  @Matches(/^#[0-9A-Fa-f]{6}$/)
  hexCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ require_tld: false })
  imageUrl?: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;
}

export class SectionBlockDto {
  @ApiProperty({ enum: ['heading', 'paragraph', 'list'] })
  @IsIn(['heading', 'paragraph', 'list'])
  type: 'heading' | 'paragraph' | 'list';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  text?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  items?: string[];
}

export class SectionInputDto {
  @ApiProperty({ example: 'Usos' })
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  title: string;

  @ApiPropertyOptional({ example: 'brush' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  icon?: string;

  @ApiProperty({ type: [SectionBlockDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SectionBlockDto)
  @ArrayMaxSize(50)
  content: SectionBlockDto[];

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;
}

export class ImageInputDto {
  @ApiProperty({ example: 'https://res.cloudinary.com/demo/image/upload/v1/x.jpg' })
  @IsUrl({ require_tld: false })
  url: string;

  @ApiProperty({ example: 'casa-color/products/foto-abc123' })
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  publicId: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isMain?: boolean;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;
}

export class CreateProductDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  catalogId: number;

  @ApiProperty({ example: 'Látex Premium' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(220)
  slug?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ require_tld: false })
  mainImageUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ require_tld: false })
  technicalSheetUrl?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @ApiPropertyOptional({ type: [PresentationInputDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PresentationInputDto)
  @ArrayMaxSize(50)
  presentations?: PresentationInputDto[];

  @ApiPropertyOptional({ type: [FinishInputDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FinishInputDto)
  @ArrayMaxSize(50)
  finishes?: FinishInputDto[];

  @ApiPropertyOptional({ type: [ColorInputDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ColorInputDto)
  @ArrayMaxSize(100)
  colors?: ColorInputDto[];

  @ApiPropertyOptional({ type: [SectionInputDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SectionInputDto)
  @ArrayMaxSize(30)
  sections?: SectionInputDto[];

  @ApiPropertyOptional({ type: [ImageInputDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ImageInputDto)
  @ArrayMaxSize(20)
  images?: ImageInputDto[];
}
