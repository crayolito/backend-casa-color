import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  buildPaginatedMeta,
  PaginatedMeta,
} from '../common/dto/pagination-query.dto';
import { BusinessException } from '../common/errors/business.exception';
import { ErrorCodes } from '../common/errors/error-codes';
import { ColorCard } from './entities/color-card.entity';
import { CreateColorCardDto } from './dto/create-color-card.dto';
import { UpdateColorCardDto } from './dto/update-color-card.dto';
import { ColorCardResponseDto } from './dto/color-card-response.dto';

const MIN_COLOR_CARDS = 2;
const MAX_COLOR_CARDS = 4;

@Injectable()
export class ColorCardsService {
  constructor(
    @InjectRepository(ColorCard)
    private readonly colorCards: Repository<ColorCard>,
  ) {}

  async findAllPublic(
    page: number,
    limit: number,
  ): Promise<{ data: ColorCardResponseDto[]; meta: PaginatedMeta }> {
    const [rows, total] = await this.colorCards.findAndCount({
      order: { sortOrder: 'ASC', id: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data: rows.map(ColorCardResponseDto.fromEntity),
      meta: buildPaginatedMeta(page, limit, total),
    };
  }

  async create(dto: CreateColorCardDto): Promise<ColorCardResponseDto> {
    const count = await this.colorCards.count();
    if (count >= MAX_COLOR_CARDS) {
      throw new BusinessException(
        ErrorCodes.COLOR_CARDS_LIMIT,
        `Máximo ${MAX_COLOR_CARDS} cartas de color`,
        HttpStatus.CONFLICT,
      );
    }

    const card = this.colorCards.create({
      imageUrl: dto.imageUrl ?? null,
      titlePrefix: dto.titlePrefix,
      titleStrong: dto.titleStrong,
      descriptionHtml: dto.descriptionHtml ?? null,
      buttonLabel: dto.buttonLabel?.trim() || 'Descargar',
      pdfUrl: dto.pdfUrl ?? null,
      sortOrder: dto.sortOrder ?? 0,
    });
    const saved = await this.colorCards.save(card);
    return ColorCardResponseDto.fromEntity(saved);
  }

  async update(
    id: number,
    dto: UpdateColorCardDto,
  ): Promise<ColorCardResponseDto> {
    const card = await this.findEntityById(id);

    if (dto.imageUrl !== undefined) card.imageUrl = dto.imageUrl ?? null;
    if (dto.titlePrefix !== undefined) card.titlePrefix = dto.titlePrefix;
    if (dto.titleStrong !== undefined) card.titleStrong = dto.titleStrong;
    if (dto.descriptionHtml !== undefined) {
      card.descriptionHtml = dto.descriptionHtml ?? null;
    }
    if (dto.buttonLabel !== undefined) {
      card.buttonLabel = dto.buttonLabel?.trim() || 'Descargar';
    }
    if (dto.pdfUrl !== undefined) card.pdfUrl = dto.pdfUrl ?? null;
    if (dto.sortOrder !== undefined) card.sortOrder = dto.sortOrder;

    const saved = await this.colorCards.save(card);
    return ColorCardResponseDto.fromEntity(saved);
  }

  async remove(id: number): Promise<void> {
    const count = await this.colorCards.count();
    if (count <= MIN_COLOR_CARDS) {
      throw new BusinessException(
        ErrorCodes.COLOR_CARDS_LIMIT,
        `Mínimo ${MIN_COLOR_CARDS} cartas de color`,
        HttpStatus.CONFLICT,
      );
    }

    const card = await this.findEntityById(id);
    await this.colorCards.remove(card);
  }

  private async findEntityById(id: number): Promise<ColorCard> {
    const card = await this.colorCards.findOne({ where: { id } });
    if (!card) {
      throw new BusinessException(
        ErrorCodes.COLOR_CARD_NOT_FOUND,
        'Carta de color no encontrada',
        HttpStatus.NOT_FOUND,
      );
    }
    return card;
  }
}
