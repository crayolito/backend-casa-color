import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'color_cards' })
export class ColorCard {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'image_url', type: 'text', nullable: true })
  imageUrl: string | null;

  @Column({ name: 'title_prefix', type: 'varchar', length: 100 })
  titlePrefix: string;

  @Column({ name: 'title_strong', type: 'varchar', length: 100 })
  titleStrong: string;

  @Column({ name: 'description_html', type: 'text', nullable: true })
  descriptionHtml: string | null;

  @Column({
    name: 'button_label',
    type: 'varchar',
    length: 100,
    default: 'Descargar',
  })
  buttonLabel: string;

  @Column({ name: 'pdf_url', type: 'text', nullable: true })
  pdfUrl: string | null;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
