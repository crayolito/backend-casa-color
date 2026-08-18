import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

export class HomeSocialLinkDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  url?: string;

  @ApiProperty({ default: false })
  @IsBoolean()
  show: boolean;
}

export class HomeSocialDto {
  @ApiProperty({ type: HomeSocialLinkDto })
  @ValidateNested()
  @Type(() => HomeSocialLinkDto)
  instagram: HomeSocialLinkDto;

  @ApiProperty({ type: HomeSocialLinkDto })
  @ValidateNested()
  @Type(() => HomeSocialLinkDto)
  tiktok: HomeSocialLinkDto;

  @ApiProperty({ type: HomeSocialLinkDto })
  @ValidateNested()
  @Type(() => HomeSocialLinkDto)
  facebook: HomeSocialLinkDto;
}

export class HomeCopyrightDto {
  @ApiProperty({
    example: '© 2026 José Alejandro Sahonero Salas',
  })
  @IsString()
  @MaxLength(300)
  text: string;

  @ApiProperty({ example: 'Crayolito' })
  @IsString()
  @MaxLength(120)
  designBy: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  designByHref?: string;
}

export class HomeFooterColumnLinkDto {
  @ApiProperty({ example: 'Empresa' })
  @IsString()
  @MaxLength(80)
  label: string;

  @ApiProperty({ example: '/empresa' })
  @IsString()
  @MaxLength(500)
  href: string;
}

export class HomeFooterColumnDto {
  @ApiPropertyOptional({
    enum: ['text', 'links', 'html'],
    default: 'text',
    description:
      'text = líneas libres; links = páginas del sitio; html = descripción enriquecida',
  })
  @IsOptional()
  @IsString()
  @Matches(/^(text|links|html)$/)
  type?: 'text' | 'links' | 'html';

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  @MaxLength(200, { each: true })
  lines?: string[];

  @ApiPropertyOptional({ type: [HomeFooterColumnLinkDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @ValidateNested({ each: true })
  @Type(() => HomeFooterColumnLinkDto)
  links?: HomeFooterColumnLinkDto[];

  /** Descripción HTML enriquecida (solo type=html). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20000)
  html?: string;
}

export class HomeFooterDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  topImageUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  logoUrl?: string;

  @ApiPropertyOptional({
    type: [HomeFooterColumnDto],
    description: 'Tres columnas del bloque rojo (texto o enlaces, a elección)',
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(3)
  @ArrayMaxSize(3)
  @ValidateNested({ each: true })
  @Type(() => HomeFooterColumnDto)
  columns?: HomeFooterColumnDto[];

  /**
   * @deprecated Colores de la franja viven en `home.find-product`
   * (`sectionBgColor` / `sectionTextColor`). Se migran al leer si faltan allá.
   */
  @ApiPropertyOptional({ example: '#dd3333', deprecated: true })
  @IsOptional()
  @IsString()
  @Matches(HEX_COLOR)
  widgetsBgColor?: string;

  /** @deprecated Ver `widgetsBgColor`. */
  @ApiPropertyOptional({ example: '#ffffff', deprecated: true })
  @IsOptional()
  @IsString()
  @Matches(HEX_COLOR)
  widgetsTextColor?: string;

  /** @deprecated Preferí `columns`. Se mapea al leer si `columns` falta. */
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  address?: string[];

  /** @deprecated Preferí `columns`. Se mapea al leer si `columns` falta. */
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  phones?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  legalLinks?: Array<{ label: string; href: string }>;

  @ApiProperty({ type: HomeSocialDto })
  @ValidateNested()
  @Type(() => HomeSocialDto)
  social: HomeSocialDto;

  @ApiProperty({ type: HomeCopyrightDto })
  @ValidateNested()
  @Type(() => HomeCopyrightDto)
  copyright: HomeCopyrightDto;
}
