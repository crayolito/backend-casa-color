import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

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

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  address?: string[];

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
