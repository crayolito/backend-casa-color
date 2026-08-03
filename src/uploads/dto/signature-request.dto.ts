import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, MaxLength, MinLength } from 'class-validator';

export const UPLOAD_FOLDERS = [
  'products',
  'categories',
  'catalogs',
  'catalogs_pdfs',
  'catalogos_page',
  'color_cards',
  'color_cards_pdfs',
  'branches',
  'finishes',
  'colors',
  'home',
] as const;

export type UploadFolder = (typeof UPLOAD_FOLDERS)[number];

export class SignatureRequestDto {
  @ApiProperty({ example: 'foto-producto.jpg' })
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  fileName: string;

  @ApiProperty({ enum: UPLOAD_FOLDERS })
  @IsIn(UPLOAD_FOLDERS)
  folder: UploadFolder;
}
