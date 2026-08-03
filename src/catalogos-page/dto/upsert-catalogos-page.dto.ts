import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpsertCatalogosPageDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  imageUrl?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  pdfUrl?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  pdfButtonLabel?: string;
}
