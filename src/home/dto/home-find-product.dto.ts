import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { HomeDestinationDto } from './home-destination.dto';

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
}
