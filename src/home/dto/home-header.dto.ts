import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class HomeHeaderDto {
  @ApiPropertyOptional({ example: '/img/casa-color-logo.jpg' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  imageUrl?: string;

  @ApiPropertyOptional({ example: 'Casa Color' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  altText?: string;

  @ApiPropertyOptional({ example: '/' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  link?: string;
}
