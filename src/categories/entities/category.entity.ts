import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToMany,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Catalog } from '../../catalogs/entities/catalog.entity';

@Entity({ name: 'categories' })
export class Category {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 160, unique: true })
  slug: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'description_2', type: 'text', nullable: true })
  description2: string | null;

  @Column({ name: 'cover_image_url', type: 'text', nullable: true })
  coverImageUrl: string | null;

  @Column({ name: 'card_image_url', type: 'text', nullable: true })
  cardImageUrl: string | null;

  @Column({ name: 'show_cover_image', type: 'boolean', default: true })
  showCoverImage: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  /** Catálogos cuya categoría principal es esta. */
  @OneToMany(() => Catalog, (catalog) => catalog.category)
  catalogs: Catalog[];

  /** Catálogos que listan esta categoría como adicional (M:N). */
  @ManyToMany(() => Catalog, (catalog) => catalog.extraCategories)
  extraCatalogs: Catalog[];
}
