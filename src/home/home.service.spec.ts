import { Test, TestingModule } from '@nestjs/testing';
import { BusinessException } from '../common/errors/business.exception';
import { CategoriesService } from '../categories/categories.service';
import { SiteSettingsService } from '../site-settings/site-settings.service';
import { HomeService } from './home.service';
import {
  DEFAULT_HOME_BANNER,
  DEFAULT_HOME_FLOATING,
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
    getCatalogTreesForCategoryIds: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HomeService,
        { provide: SiteSettingsService, useValue: siteSettings },
        { provide: CategoriesService, useValue: categoriesService },
      ],
    }).compile();
    service = module.get(HomeService);
  });

  it('getAggregatedHome returns defaults when keys missing', async () => {
    siteSettings.findManyByKeys.mockResolvedValue([]);
    categoriesService.findByIds.mockResolvedValue([]);

    const result = await service.getAggregatedHome();

    expect(result.header.altText).toBe(DEFAULT_HOME_HEADER.altText);
    expect(result.banner.slides.length).toBe(DEFAULT_HOME_BANNER.slides.length);
    expect(result.categories.items).toEqual([]);
    expect(result.footer.copyright.designBy).toBe('Crayolito');
    expect(result.floating.whatsapp.enabled).toBe(
      DEFAULT_HOME_FLOATING.whatsapp.enabled,
    );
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
              description2: 'Override 2',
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
        description2: 'Desc 2 BD',
        cardImageUrl: '/bd.jpg',
        coverImageUrl: null,
      },
    ]);
    categoriesService.getCatalogTreesForCategoryIds.mockResolvedValue(
      new Map([
        [
          1,
          [
            {
              id: 10,
              name: 'Cat A',
              slug: 'cat-a',
              imageUrl: null,
              products: [{ id: 1, title: 'P', slug: 'p' }],
            },
          ],
        ],
      ]),
    );

    const result = await service.getAggregatedHome();

    expect(result.header.altText).toBe('Custom');
    expect(result.categories.title).toBe('Líneas');
    expect(result.categories.items).toHaveLength(1);
    expect(result.categories.items[0]).toMatchObject({
      categoryId: 1,
      name: 'Decoración',
      description: 'Override home',
      description2: 'Override 2',
      imageUrl: '/bd.jpg',
      catalogs: [
        {
          id: 10,
          name: 'Cat A',
          slug: 'cat-a',
          products: [{ id: 1, title: 'P', slug: 'p' }],
        },
      ],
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

  it('upsertSection rejects nav with fewer than 3 items', async () => {
    await expect(
      service.upsertSection('nav', {
        items: [
          { id: 'a', label: 'A', children: [] },
          { id: 'b', label: 'B', children: [] },
        ],
      }),
    ).rejects.toBeInstanceOf(BusinessException);
  });

  it('upsertSection rejects nav with more than 7 items', async () => {
    await expect(
      service.upsertSection('nav', {
        items: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((id) => ({
          id,
          label: id,
          children: [],
        })),
      }),
    ).rejects.toBeInstanceOf(BusinessException);
  });

  it('getAggregatedHome maps legacy footer address/phones to columns', async () => {
    siteSettings.findManyByKeys.mockResolvedValue([
      {
        key: 'home.footer',
        value: {
          social: {
            instagram: { url: '', show: false },
            tiktok: { url: '', show: false },
            facebook: { url: '', show: false },
          },
          copyright: { text: '©', designBy: 'Crayolito' },
          address: ['Calle 1', 'La Paz'],
          phones: ['+591 2 111'],
        },
      },
    ]);
    categoriesService.findByIds.mockResolvedValue([]);

    const result = await service.getAggregatedHome();

    expect(result.footer.columns).toEqual([
      { type: 'text', lines: ['Calle 1', 'La Paz'], links: [] },
      {
        type: 'text',
        lines: ['Consultas y pedidos', '+591 2 111'],
        links: [],
      },
      { type: 'text', lines: [], links: [] },
    ]);
    expect(result.footer.widgetsBgColor).toBe('#dd3333');
    expect(result.findProduct.sectionBgColor).toBe('#dd3333');
    expect(result.findProduct.sectionTextColor).toBe('#ffffff');
  });

  it('getAggregatedHome keeps footer widget colors without leaking into find-product', async () => {
    siteSettings.findManyByKeys.mockResolvedValue([
      {
        key: 'home.find-product',
        value: { title: 'Buscá' },
      },
      {
        key: 'home.footer',
        value: {
          social: {
            instagram: { url: '', show: false },
            tiktok: { url: '', show: false },
            facebook: { url: '', show: false },
          },
          copyright: { text: '©', designBy: 'Crayolito' },
          widgetsBgColor: '#112233',
          widgetsTextColor: '#abcdef',
        },
      },
    ]);
    categoriesService.findByIds.mockResolvedValue([]);

    const result = await service.getAggregatedHome();

    // El footer conserva sus colores propios (ya no se descartan)…
    expect(result.footer.widgetsBgColor).toBe('#112233');
    expect(result.footer.widgetsTextColor).toBe('#abcdef');
    // …pero find-product usa los suyos (default) y no migra desde el footer.
    expect(result.findProduct.sectionBgColor).toBe('#dd3333');
    expect(result.findProduct.sectionTextColor).toBe('#ffffff');
  });

  it('getAggregatedHome truncates nav items over 7 and persists', async () => {
    const items = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((id) => ({
      id,
      label: id,
      children: [],
    }));
    siteSettings.findManyByKeys.mockResolvedValue([
      { key: 'home.nav', value: { items } },
    ]);
    siteSettings.upsert.mockResolvedValue({
      key: 'home.nav',
      value: { items: items.slice(0, 7) },
      updatedAt: new Date(),
    });
    categoriesService.findByIds.mockResolvedValue([]);

    const result = await service.getAggregatedHome();

    expect(result.nav.items).toHaveLength(7);
    expect(result.nav.items.map((i) => i.id)).toEqual([
      'a',
      'b',
      'c',
      'd',
      'e',
      'f',
      'g',
    ]);
    expect(siteSettings.upsert).toHaveBeenCalledWith(
      'home.nav',
      expect.objectContaining({
        value: expect.objectContaining({ items: expect.any(Array) }),
      }),
    );
  });
});
