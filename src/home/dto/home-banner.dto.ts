import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { HomeDestinationDto } from './home-destination.dto';

export class HomeSlideDto {
  @ApiProperty()
  @IsString()
  @MaxLength(80)
  id: string;

  @ApiProperty()
  @IsString()
  @MaxLength(2000)
  imageUrl: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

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

  @ApiPropertyOptional({ enum: ['top', 'middle', 'bottom'] })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  textPosition?: 'top' | 'middle' | 'bottom';

  @ApiPropertyOptional({ enum: ['dark', 'light'] })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  scheme?: 'dark' | 'light';
}

export class HomeBannerDto {
  @ApiProperty({ default: true })
  @IsBoolean()
  autoplay: boolean;

  @ApiProperty({ default: 5000, minimum: 1000, maximum: 60000 })
  @IsInt()
  @Min(1000)
  @Max(60_000)
  intervalMs: number;

  @ApiProperty({ type: [HomeSlideDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => HomeSlideDto)
  slides: HomeSlideDto[];
}
