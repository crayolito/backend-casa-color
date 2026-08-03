import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpsertCartasPageDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  heroImageUrl?: string | null;
}
