import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BusinessException } from '../common/errors/business.exception';
import { ColorCard } from './entities/color-card.entity';
import { ColorCardsService } from './color-cards.service';

describe('ColorCardsService', () => {
  let service: ColorCardsService;
  const colorCards = {
    findAndCount: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn((x) => x),
    save: jest.fn(),
    remove: jest.fn(),
  };

  const baseCard = {
    id: 1,
    imageUrl: null as string | null,
    titlePrefix: 'Cartas de',
    titleStrong: 'Color',
    descriptionHtml: null as string | null,
    buttonLabel: 'Descargar',
    pdfUrl: null as string | null,
    sortOrder: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ColorCardsService,
        { provide: getRepositoryToken(ColorCard), useValue: colorCards },
      ],
    }).compile();
    service = module.get(ColorCardsService);
  });

  it('create happy path', async () => {
    colorCards.save.mockResolvedValue({ ...baseCard });

    const result = await service.create({
      titlePrefix: 'Cartas de',
      titleStrong: 'Color',
    });

    expect(colorCards.create).toHaveBeenCalledWith(
      expect.objectContaining({
        titlePrefix: 'Cartas de',
        titleStrong: 'Color',
        buttonLabel: 'Descargar',
        sortOrder: 0,
        imageUrl: null,
        pdfUrl: null,
      }),
    );
    expect(result.titlePrefix).toBe('Cartas de');
    expect(result.titleStrong).toBe('Color');
    expect(result.buttonLabel).toBe('Descargar');
    expect(result.pdfUrl).toBeNull();
  });

  it('findAllPublic orders by sortOrder and maps meta', async () => {
    colorCards.findAndCount.mockResolvedValue([[{ ...baseCard }], 1]);

    const result = await service.findAllPublic(1, 50);

    expect(colorCards.findAndCount).toHaveBeenCalledWith({
      order: { sortOrder: 'ASC', id: 'ASC' },
      skip: 0,
      take: 50,
    });
    expect(result.data).toHaveLength(1);
    expect(result.data[0].titleStrong).toBe('Color');
    expect(result.meta.total).toBe(1);
    expect(result.meta.page).toBe(1);
    expect(result.meta.limit).toBe(50);
  });

  it('update with missing id throws BusinessException', async () => {
    colorCards.findOne.mockResolvedValue(null);

    await expect(
      service.update(999, { titleStrong: 'X' }),
    ).rejects.toBeInstanceOf(BusinessException);
  });

  it('remove with missing id throws BusinessException', async () => {
    colorCards.findOne.mockResolvedValue(null);

    await expect(service.remove(999)).rejects.toBeInstanceOf(BusinessException);
  });
});
