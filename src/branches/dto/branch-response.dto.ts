import { Branch } from '../entities/branch.entity';

export class BranchResponseDto {
  id: number;
  name: string;
  addressLines: string[];
  phone: string;
  email: string;
  hours: string[];
  lat: number;
  lng: number;
  imageUrl: string | null;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;

  static fromEntity(entity: Branch): BranchResponseDto {
    return {
      id: entity.id,
      name: entity.name,
      addressLines: entity.addressLines ?? [],
      phone: entity.phone,
      email: entity.email,
      hours: entity.hours ?? [],
      lat: entity.lat,
      lng: entity.lng,
      imageUrl: entity.imageUrl ?? null,
      sortOrder: entity.sortOrder ?? 0,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }
}
