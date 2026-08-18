import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class HomeNavDestinationDto {
  @ApiProperty({ enum: ['category', 'catalog', 'page'] })
  @IsIn(['category', 'catalog', 'page'])
  type: 'category' | 'catalog' | 'page';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(220)
  slug?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string;
}

export class HomeNavSubItemDto {
  @ApiProperty()
  @IsString()
  @MaxLength(80)
  id: string;

  @ApiProperty()
  @IsString()
  @MaxLength(120)
  label: string;

  @ApiPropertyOptional({ type: HomeNavDestinationDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => HomeNavDestinationDto)
  destination?: HomeNavDestinationDto;
}

export class HomeNavItemDto {
  @ApiProperty()
  @IsString()
  @MaxLength(80)
  id: string;

  @ApiProperty()
  @IsString()
  @MaxLength(120)
  label: string;

  @ApiPropertyOptional({ type: HomeNavDestinationDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => HomeNavDestinationDto)
  destination?: HomeNavDestinationDto;

  @ApiProperty({ type: [HomeNavSubItemDto] })
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => HomeNavSubItemDto)
  children: HomeNavSubItemDto[];
}

export class HomeNavDto {
  @ApiProperty({ type: [HomeNavItemDto] })
  @IsArray()
  @ArrayMinSize(3)
  @ArrayMaxSize(5)
  @ValidateNested({ each: true })
  @Type(() => HomeNavItemDto)
  items: HomeNavItemDto[];
}
