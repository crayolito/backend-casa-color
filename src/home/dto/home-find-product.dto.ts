import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { HomeDestinationDto } from './home-destination.dto';

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

export class HomeFindProductDto {
  @ApiProperty({ example: 'Encuentra un producto' })
  @IsString()
  @MaxLength(200)
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  imageUrl?: string;

  /** Imagen decorativa entre banner y esta sección. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  decorImageUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  buttonText?: string;

  @ApiPropertyOptional({ type: HomeDestinationDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => HomeDestinationDto)
  buttonDestination?: HomeDestinationDto;

  /** Color de fondo de la franja «Encuentra tu producto». */
  @ApiPropertyOptional({ example: '#dd3333' })
  @IsOptional()
  @IsString()
  @Matches(HEX_COLOR)
  sectionBgColor?: string;

  /** Color del título de la franja. */
  @ApiPropertyOptional({ example: '#ffffff' })
  @IsOptional()
  @IsString()
  @Matches(HEX_COLOR)
  sectionTextColor?: string;
}
