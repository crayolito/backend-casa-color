import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BusinessException } from '../common/errors/business.exception';
import { ErrorCodes } from '../common/errors/error-codes';
import { Catalog } from '../catalogs/entities/catalog.entity';
import { Category } from '../categories/entities/category.entity';
import { Product } from '../products/entities/product.entity';
import { SiteSettingsService } from '../site-settings/site-settings.service';
import { FichasTecnicasService } from './fichas-tecnicas.service';

describe('FichasTecnicasService', () => {
  let service: FichasTecnicasService;

  const siteSettings = {
    findManyByKeys: jest.fn(),
    upsert: jest.fn(),
  };

  const categories = {
    find: jest.fn(),
  };

  const catalogsQb = {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    orWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    addOrderBy: jest.fn().mockReturnThis(),
    getMany: jest.fn(),
  };

  const catalogs = {
    createQueryBuilder: jest.fn(() => catalogsQb),
  };

  const productsQb = {
    innerJoin: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    addSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    addOrderBy: jest.fn().mockReturnThis(),
    getRawMany: jest.fn(),
  };

  const products = {
    createQueryBuilder: jest.fn(() => productsQb),
    find: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    catalogsQb.getMany.mockResolvedValue([]);
    productsQb.getRawMany.mockResolvedValue([]);
    products.find.mockResolvedValue([]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FichasTecnicasService,
        { provide: SiteSettingsService, useValue: siteSettings },
        { provide: getRepositoryToken(Category), useValue: categories },
        { provide: getRepositoryToken(Catalog), useValue: catalogs },
        { provide: getRepositoryToken(Product), useValue: products },
      ],
    }).compile();

    service = module.get(FichasTecnicasService);
  });

  it('getPublic happy path resolves categories with PDF products', async () => {
    siteSettings.findManyByKeys.mockResolvedValue([
      {
        key: 'fichas_tecnicas',
        value: {
          heroImageUrl: 'https://cdn.example/hero.jpg',
          heading: 'Fichas Técnicas',
          categories: [
            { categoryId: 1, imageUrl: 'https://cdn.example/deco.jpg', label: 'Línea Deco' },
            { categoryId: 2, imageUrl: null, label: 'Línea Tecno' },
            { categoryId: 3, imageUrl: null, label: 'Línea Art' },
          ],
        },
      },
    ]);
    categories.find.mockResolvedValue([
      { id: 1, name: 'Deco', slug: 'deco', cardImageUrl: 'https://cdn.example/deco-cat.jpg', coverImageUrl: null },
      { id: 2, name: 'Tecno', slug: 'tecno', cardImageUrl: null, coverImageUrl: null },
      { id: 3, name: 'Art', slug: 'art', cardImageUrl: 'https://cdn.example/art.jpg', coverImageUrl: null },
    ]);
    catalogsQb.getMany.mockResolvedValue([
      {
        id: 10,
        name: 'Mate',
        slug: 'mate',
        categoryId: 1,
        extraCategories: [],
      },
    ]);
    productsQb.getRawMany.mockResolvedValue([
      {
        id: 100,
        title: 'EMI-25',
        slug: 'emi-25',
        catalogId: 10,
        technicalSheetUrl: 'https://cdn.example/emi-25.pdf',
      },
    ]);

    const result = await service.getPublic();

    expect(result.heading).toBe('Fichas Técnicas');
    expect(result.heroImageUrl).toBe('https://cdn.example/hero.jpg');
    expect(result.categories).toHaveLength(3);
    expect(result.categories[0]).toMatchObject({
      categoryId: 1,
      label: 'Deco',
      imageUrl: 'https://cdn.example/deco-cat.jpg',
      slug: 'deco',
      name: 'Deco',
    });
    expect(result.categories[2]).toMatchObject({
      categoryId: 3,
      label: 'Art',
      imageUrl: 'https://cdn.example/art.jpg',
    });
    expect(result.categories[0].catalogs).toEqual([
      {
        id: 10,
        name: 'Mate',
        slug: 'mate',
        products: [
          {
            id: 100,
            title: 'EMI-25',
            slug: 'emi-25',
            technicalSheetUrl: 'https://cdn.example/emi-25.pdf',
          },
        ],
      },
    ]);
  });

  it('upsert rejects fewer than 3 categories', async () => {
    await expect(
      service.upsert({
        heading: 'Fichas',
        categories: [
          { categoryId: 1, label: 'A' },
          { categoryId: 2, label: 'B' },
        ],
      }),
    ).rejects.toMatchObject({
      code: ErrorCodes.FICHAS_TECNICAS_INVALID,
    });
    expect(siteSettings.upsert).not.toHaveBeenCalled();
  });

  it('upsert rejects more than 4 categories', async () => {
    await expect(
      service.upsert({
        heading: 'Fichas',
        categories: [
          { categoryId: 1, label: 'A' },
          { categoryId: 2, label: 'B' },
          { categoryId: 3, label: 'C' },
          { categoryId: 4, label: 'D' },
          { categoryId: 5, label: 'E' },
        ],
      }),
    ).rejects.toBeInstanceOf(BusinessException);
    expect(siteSettings.upsert).not.toHaveBeenCalled();
  });

  it('upsert happy path persists setting and returns public payload', async () => {
    categories.find.mockResolvedValue([
      { id: 1, name: 'Deco', slug: 'deco', cardImageUrl: 'https://cdn.example/deco.jpg', coverImageUrl: null },
      { id: 2, name: 'Tecno', slug: 'tecno', cardImageUrl: null, coverImageUrl: null },
      { id: 3, name: 'Art', slug: 'art', cardImageUrl: null, coverImageUrl: null },
    ]);
    siteSettings.upsert.mockResolvedValue({ key: 'fichas_tecnicas', value: {} });
    siteSettings.findManyByKeys.mockResolvedValue([
      {
        key: 'fichas_tecnicas',
        value: {
          heroImageUrl: null,
          heading: 'Fichas Técnicas',
          categories: [
            { categoryId: 1, label: 'Deco', imageUrl: 'https://cdn.example/deco.jpg' },
            { categoryId: 2, label: 'Tecno', imageUrl: null },
            { categoryId: 3, label: 'Art', imageUrl: null },
          ],
        },
      },
    ]);

    const result = await service.upsert({
      heading: 'Fichas Técnicas',
      heroImageUrl: null,
      categories: [
        { categoryId: 1 },
        { categoryId: 2 },
        { categoryId: 3 },
      ],
    });

    expect(siteSettings.upsert).toHaveBeenCalledWith('fichas_tecnicas', {
      value: expect.objectContaining({
        heading: 'Fichas Técnicas',
        categories: expect.arrayContaining([
          expect.objectContaining({
            categoryId: 1,
            label: 'Deco',
            imageUrl: 'https://cdn.example/deco.jpg',
          }),
        ]),
      }),
    });
    expect(result.categories).toHaveLength(3);
    expect(result.categories[0]).toMatchObject({
      label: 'Deco',
      imageUrl: 'https://cdn.example/deco.jpg',
    });
  });
});
