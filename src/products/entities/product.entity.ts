import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Catalog } from '../../catalogs/entities/catalog.entity';
import { ProductColor } from './product-color.entity';
import { ProductFinish } from './product-finish.entity';
import { ProductImage } from './product-image.entity';
import { ProductPresentation } from './product-presentation.entity';
import { ProductSection } from './product-section.entity';

@Entity({ name: 'products' })
export class Product {
  @PrimaryGeneratedColumn()
  id: number;

  /**
   * Primer catálogo (compat / orden de display). NULL = producto suelto sin catálogo.
   * Fuente de verdad M:N: `catalogs`.
   */
  @Column({ name: 'catalog_id', type: 'int', nullable: true })
  catalogId: number | null;

  @ManyToOne(() => Catalog, (catalog) => catalog.products, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'catalog_id' })
  catalog: Catalog | null;

  @ManyToMany(() => Catalog)
  @JoinTable({
    name: 'product_catalogs',
    joinColumn: { name: 'product_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'catalog_id', referencedColumnName: 'id' },
  })
  catalogs: Catalog[];

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ type: 'varchar', length: 220, unique: true })
  slug: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'main_image_url', type: 'text', nullable: true })
  mainImageUrl: string | null;

  @Column({ name: 'technical_sheet_url', type: 'text', nullable: true })
  technicalSheetUrl: string | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'display_order', type: 'int', default: 0 })
  displayOrder: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @OneToMany(() => ProductPresentation, (p) => p.product, { cascade: true })
  presentations: ProductPresentation[];

  @OneToMany(() => ProductFinish, (f) => f.product, { cascade: true })
  finishes: ProductFinish[];

  @OneToMany(() => ProductColor, (c) => c.product, { cascade: true })
  colors: ProductColor[];

  @OneToMany(() => ProductSection, (s) => s.product, { cascade: true })
  sections: ProductSection[];

  @OneToMany(() => ProductImage, (i) => i.product, { cascade: true })
  images: ProductImage[];
}
