import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BusinessException } from '../common/errors/business.exception';
import { CategoriesService } from '../categories/categories.service';
import { Catalog } from '../catalogs/entities/catalog.entity';
import { Product } from '../products/entities/product.entity';
import { SiteSettingsService } from '../site-settings/site-settings.service';
import { HomeService } from './home.service';
import {
  DEFAULT_HOME_BANNER,
  DEFAULT_HOME_HEADER,
} from './home.defaults';

describe('HomeService', () => {
  let service: HomeService;

  const siteSettings = {
    findManyByKeys: jest.fn(),
    upsert: jest.fn(),
  };
  const categoriesService = {
    findByIds: jest.fn(),
  };
  const catalogsRepo = {
    createQueryBuilder: jest.fn(),
  };
  const productsRepo = {
    createQueryBuilder: jest.fn(),
    find: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HomeService,
        { provide: SiteSettingsService, useValue: siteSettings },
        { provide: CategoriesService, useValue: categoriesService },
        { provide: getRepositoryToken(Catalog), useValue: catalogsRepo },
        { provide: getRepositoryToken(Product), useValue: productsRepo },
      ],
    }).compile();
    service = module.get(HomeService);
  });

  function emptyCatalogsQb() {
    return {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      orWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([]),
    };
  }

  it('getAggregatedHome returns defaults when keys missing', async () => {
    siteSettings.findManyByKeys.mockResolvedValue([]);
    categoriesService.findByIds.mockResolvedValue([]);

    const result = await service.getAggregatedHome();

    expect(result.header.altText).toBe(DEFAULT_HOME_HEADER.altText);
    expect(result.banner.slides.length).toBe(DEFAULT_HOME_BANNER.slides.length);
    expect(result.categories.items).toEqual([]);
    expect(result.footer.copyright.designBy).toBe('Crayolito');
    expect(result.floating.whatsapp.enabled).toBe(false);
    expect(result.nav.items.length).toBeGreaterThan(0);
  });

  it('getAggregatedHome merges stored keys and resolves categories', async () => {
    siteSettings.findManyByKeys.mockResolvedValue([
      {
        key: 'home.header',
        value: {
          imageUrl: '/custom.png',
          altText: 'Custom',
        },
      },
      {
        key: 'home.categories',
        value: {
          title: 'Líneas',
          items: [
            {
              categoryId: 1,
              displayOrder: 0,
              description: 'Override home',
              imageUrl: '/home-deco.jpg',
            },
            { categoryId: 99, displayOrder: 1 },
          ],
        },
      },
    ]);
    categoriesService.findByIds.mockResolvedValue([
      {
        id: 1,
        name: 'Decoración',
        slug: 'decoracion',
        description: 'Desc BD',
        imageUrl: '/bd.jpg',
      },
    ]);
    catalogsRepo.createQueryBuilder.mockReturnValue(emptyCatalogsQb());

    const result = await service.getAggregatedHome();

    expect(result.header.altText).toBe('Custom');
    expect(result.categories.title).toBe('Líneas');
    expect(result.categories.items).toHaveLength(1);
    expect(result.categories.items[0]).toMatchObject({
      categoryId: 1,
      name: 'Decoración',
      description: 'Override home',
      imageUrl: '/home-deco.jpg',
    });
  });

  it('upsertSection rejects invalid section', async () => {
    await expect(
      service.upsertSection('unknown', {}),
    ).rejects.toBeInstanceOf(BusinessException);
  });

  it('upsertSection validates and saves banner', async () => {
    await expect(
      service.upsertSection('banner', {
        autoplay: true,
        intervalMs: 5000,
        slides: [],
      }),
    ).rejects.toBeInstanceOf(BusinessException);

    siteSettings.upsert.mockResolvedValue({
      key: 'home.banner',
      value: {
        autoplay: true,
        intervalMs: 5000,
        slides: [{ id: '1', imageUrl: '/a.jpg' }],
      },
      updatedAt: new Date(),
    });

    const saved = await service.upsertSection('banner', {
      autoplay: true,
      intervalMs: 5000,
      slides: [{ id: '1', imageUrl: '/a.jpg' }],
    });
    expect(saved.key).toBe('home.banner');
    expect(siteSettings.upsert).toHaveBeenCalled();
  });

  it('upsertSection rejects invalid buttonDestination type', async () => {
    await expect(
      service.upsertSection('banner', {
        autoplay: true,
        intervalMs: 5000,
        slides: [
          {
            id: '1',
            imageUrl: '/a.jpg',
            buttonText: 'Ir',
            buttonDestination: {
              type: 'page',
              id: 1,
              slug: 'x',
              name: 'X',
            },
          },
        ],
      }),
    ).rejects.toBeInstanceOf(BusinessException);
  });

  it('upsertSection rejects invalid floating phone', async () => {
    await expect(
      service.upsertSection('floating', {
        whatsapp: {
          enabled: true,
          phone: 'abc',
          message: 'Hola',
        },
      }),
    ).rejects.toBeInstanceOf(BusinessException);
  });
});
