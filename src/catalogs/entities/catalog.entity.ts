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
import { Category } from '../../categories/entities/category.entity';
import { Product } from '../../products/entities/product.entity';

@Entity({ name: 'catalogs' })
export class Catalog {
  @PrimaryGeneratedColumn()
  id: number;

  /** Categoría principal. NULL = catálogo sin categoría (suelto). */
  @Column({ name: 'category_id', type: 'int', nullable: true })
  categoryId: number | null;

  @ManyToOne(() => Category, (category) => category.catalogs, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'category_id' })
  category: Category | null;

  /**
   * Categorías adicionales (M:N). No incluye la principal (`categoryId`).
   * Tabla intermedia: catalog_categories.
   */
  @ManyToMany(() => Category, (category) => category.extraCatalogs)
  @JoinTable({
    name: 'catalog_categories',
    joinColumn: { name: 'catalog_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'category_id', referencedColumnName: 'id' },
  })
  extraCategories: Category[];

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 160, unique: true })
  slug: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'image_url', type: 'text', nullable: true })
  imageUrl: string | null;

  @Column({ name: 'show_cover_image', type: 'boolean', default: true })
  showCoverImage: boolean;

  @Column({ name: 'pdf_url', type: 'text', nullable: true })
  pdfUrl: string | null;

  @Column({
    name: 'pdf_button_label',
    type: 'varchar',
    length: 50,
    default: 'Descargar PDF',
  })
  pdfButtonLabel: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @OneToMany(() => Product, (product) => product.catalog)
  products: Product[];
}
