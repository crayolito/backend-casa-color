import { Product } from '../entities/product.entity';
import { SectionBlock } from '../entities/product-section.entity';

export class ProductResponseDto {
  id: number;
  catalogId: number;
  title: string;
  slug: string;
  description: string | null;
  mainImageUrl: string | null;
  technicalSheetUrl: string | null;
  isActive: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
  presentations: Array<{
    id: number;
    value: string;
    displayOrder: number;
  }>;
  finishes: Array<{
    id: number;
    name: string;
    imageUrl: string | null;
    displayOrder: number;
  }>;
  colors: Array<{
    id: number;
    name: string;
    hexCode: string | null;
    imageUrl: string | null;
    displayOrder: number;
  }>;
  sections: Array<{
    id: number;
    title: string;
    icon: string | null;
    content: SectionBlock[];
    displayOrder: number;
  }>;
  images: Array<{
    id: number;
    url: string;
    publicId: string;
    isMain: boolean;
    displayOrder: number;
  }>;

  static fromEntity(entity: Product): ProductResponseDto {
    return {
      id: entity.id,
      catalogId: entity.catalogId,
      title: entity.title,
      slug: entity.slug,
      description: entity.description,
      mainImageUrl: entity.mainImageUrl,
      technicalSheetUrl: entity.technicalSheetUrl,
      isActive: entity.isActive,
      displayOrder: entity.displayOrder,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      presentations: (entity.presentations ?? [])
        .slice()
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((p) => ({
          id: p.id,
          value: p.value,
          displayOrder: p.displayOrder,
        })),
      finishes: (entity.finishes ?? [])
        .slice()
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((f) => ({
          id: f.id,
          name: f.name,
          imageUrl: f.imageUrl,
          displayOrder: f.displayOrder,
        })),
      colors: (entity.colors ?? [])
        .slice()
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((c) => ({
          id: c.id,
          name: c.name,
          hexCode: c.hexCode,
          imageUrl: c.imageUrl,
          displayOrder: c.displayOrder,
        })),
      sections: (entity.sections ?? [])
        .slice()
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((s) => ({
          id: s.id,
          title: s.title,
          icon: s.icon,
          content: s.content,
          displayOrder: s.displayOrder,
        })),
      images: (entity.images ?? [])
        .slice()
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((i) => ({
          id: i.id,
          url: i.url,
          publicId: i.publicId,
          isMain: i.isMain,
          displayOrder: i.displayOrder,
        })),
    };
  }
}
