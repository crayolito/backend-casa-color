import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class AdminSearchQueryDto {
  @ApiPropertyOptional({ description: 'Término de búsqueda (mín. 2 caracteres)' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;
}
