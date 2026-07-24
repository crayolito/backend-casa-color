import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export class HomeWhatsappDto {
  @ApiProperty({ default: false })
  @IsBoolean()
  enabled: boolean;

  @ApiPropertyOptional({
    description: 'Número con código de país, solo dígitos',
    example: '59170000000',
  })
  @ValidateIf((o: HomeWhatsappDto) => o.enabled === true)
  @IsString()
  @Matches(/^\d{6,15}$/, {
    message: 'phone debe ser solo dígitos (6-15), con código de país',
  })
  phone?: string;

  @ApiPropertyOptional({ example: 'Hola, quiero información' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  message?: string;
}

export class HomeFloatingDto {
  @ApiProperty({ type: HomeWhatsappDto })
  @ValidateNested()
  @Type(() => HomeWhatsappDto)
  whatsapp: HomeWhatsappDto;
}
