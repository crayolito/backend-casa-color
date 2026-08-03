import { Test, TestingModule } from '@nestjs/testing';
import { SiteSettingsService } from '../site-settings/site-settings.service';
import { CatalogosPageService } from './catalogos-page.service';
import { DEFAULT_CATALOGOS_PAGE_CONTENT } from './catalogos-page.defaults';

describe('CatalogosPageService', () => {
  let service: CatalogosPageService;
  const siteSettings = {
    findManyByKeys: jest.fn(),
    upsert: jest.fn(),
  };

  beforeEach(async () => {
    siteSettings.findManyByKeys.mockReset();
    siteSettings.upsert.mockReset();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CatalogosPageService,
        { provide: SiteSettingsService, useValue: siteSettings },
      ],
    }).compile();

    service = module.get(CatalogosPageService);
  });

  it('returns defaults when setting is missing', async () => {
    siteSettings.findManyByKeys.mockResolvedValue([]);
    await expect(service.getPublic()).resolves.toEqual(
      DEFAULT_CATALOGOS_PAGE_CONTENT,
    );
  });

  it('merges stored value with defaults', async () => {
    siteSettings.findManyByKeys.mockResolvedValue([
      {
        key: 'catalogos_page',
        value: {
          imageUrl: '/img.jpg',
          pdfUrl: '/a.pdf',
          pdfButtonLabel: 'VER PDF',
        },
      },
    ]);
    await expect(service.getPublic()).resolves.toEqual({
      imageUrl: '/img.jpg',
      pdfUrl: '/a.pdf',
      pdfButtonLabel: 'VER PDF',
    });
  });

  it('upserts normalized content', async () => {
    siteSettings.upsert.mockResolvedValue({ key: 'catalogos_page' });
    const result = await service.upsert({
      imageUrl: '  ',
      pdfUrl: ' /docs/x.pdf ',
      pdfButtonLabel: '  Descargar  ',
    });
    expect(result).toEqual({
      imageUrl: null,
      pdfUrl: '/docs/x.pdf',
      pdfButtonLabel: 'Descargar',
    });
    expect(siteSettings.upsert).toHaveBeenCalledWith(
      'catalogos_page',
      expect.objectContaining({
        value: expect.objectContaining({
          pdfUrl: '/docs/x.pdf',
          pdfButtonLabel: 'Descargar',
        }),
      }),
    );
  });
});
