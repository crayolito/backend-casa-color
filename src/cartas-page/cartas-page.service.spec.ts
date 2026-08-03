import { Test, TestingModule } from '@nestjs/testing';
import { SiteSettingsService } from '../site-settings/site-settings.service';
import { CartasPageService } from './cartas-page.service';
import { DEFAULT_CARTAS_PAGE_CONTENT } from './cartas-page.defaults';

describe('CartasPageService', () => {
  let service: CartasPageService;
  const siteSettings = {
    findManyByKeys: jest.fn(),
    upsert: jest.fn(),
  };

  beforeEach(async () => {
    siteSettings.findManyByKeys.mockReset();
    siteSettings.upsert.mockReset();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CartasPageService,
        { provide: SiteSettingsService, useValue: siteSettings },
      ],
    }).compile();

    service = module.get(CartasPageService);
  });

  it('returns defaults when setting is missing', async () => {
    siteSettings.findManyByKeys.mockResolvedValue([]);
    await expect(service.getPublic()).resolves.toEqual(
      DEFAULT_CARTAS_PAGE_CONTENT,
    );
  });

  it('merges stored value with defaults', async () => {
    siteSettings.findManyByKeys.mockResolvedValue([
      {
        key: 'cartas_de_color',
        value: { heroImageUrl: '/hero.jpg' },
      },
    ]);
    await expect(service.getPublic()).resolves.toEqual({
      heroImageUrl: '/hero.jpg',
    });
  });

  it('upserts normalized content', async () => {
    siteSettings.upsert.mockResolvedValue({ key: 'cartas_de_color' });
    const result = await service.upsert({
      heroImageUrl: '  /docs/hero.jpg  ',
    });
    expect(result).toEqual({ heroImageUrl: '/docs/hero.jpg' });
    expect(siteSettings.upsert).toHaveBeenCalledWith(
      'cartas_de_color',
      expect.objectContaining({
        value: expect.objectContaining({
          heroImageUrl: '/docs/hero.jpg',
        }),
      }),
    );
  });

  it('normalizes blank hero to null', async () => {
    siteSettings.upsert.mockResolvedValue({ key: 'cartas_de_color' });
    const result = await service.upsert({ heroImageUrl: '   ' });
    expect(result).toEqual({ heroImageUrl: null });
  });
});
