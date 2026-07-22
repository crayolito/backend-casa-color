import { ApiProperty } from '@nestjs/swagger';
import { IsObject } from 'class-validator';

export class UpsertSiteSettingDto {
  @ApiProperty({
    description: 'Blob JSON de configuración (esquema fijo en el frontend)',
    example: {
      telefono: '+591 700 00000',
      email: 'info@empresa.com',
    },
  })
  @IsObject()
  value: Record<string, unknown>;
}
