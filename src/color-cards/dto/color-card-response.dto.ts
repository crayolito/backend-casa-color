import { ColorCard } from '../entities/color-card.entity';

export class ColorCardResponseDto {
  id: number;
  imageUrl: string | null;
  titlePrefix: string;
  titleStrong: string;
  descriptionHtml: string | null;
  buttonLabel: string;
  pdfUrl: string | null;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;

  static fromEntity(entity: ColorCard): ColorCardResponseDto {
    return {
      id: entity.id,
      imageUrl: entity.imageUrl ?? null,
      titlePrefix: entity.titlePrefix,
      titleStrong: entity.titleStrong,
      descriptionHtml: entity.descriptionHtml ?? null,
      buttonLabel: entity.buttonLabel ?? 'Descargar',
      pdfUrl: entity.pdfUrl ?? null,
      sortOrder: entity.sortOrder ?? 0,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }
}
