import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateBranchDto {
  @ApiProperty({ example: 'Sucursal Centro' })
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  name: string;

  @ApiProperty({ type: [String], example: ['Calle Ayacucho 168', 'Casco Viejo'] })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  addressLines: string[];

  @ApiProperty({ example: '+591 3 333-4101' })
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  phone: string;

  @ApiProperty({ example: 'centro@pinturas-colom.bo' })
  @IsEmail()
  @MaxLength(150)
  email: string;

  @ApiProperty({ type: [String], example: ['Lun–Vie 08:00–18:00'] })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  hours: string[];

  @ApiProperty({ example: -17.7833 })
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat: number;

  @ApiProperty({ example: -63.1829 })
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ require_tld: false })
  imageUrl?: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
