import { Test, TestingModule } from '@nestjs/testing';
import { SiteSettingsService } from '../site-settings/site-settings.service';
import {
  DEFAULT_EMPRESA_CONTENT,
  DEFAULT_EMPRESA_TITLE_COLOR,
} from './empresa.defaults';
import { EmpresaService } from './empresa.service';

describe('EmpresaService', () => {
  let service: EmpresaService;

  const siteSettings = {
    findManyByKeys: jest.fn(),
    upsert: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmpresaService,
        { provide: SiteSettingsService, useValue: siteSettings },
      ],
    }).compile();

    service = module.get(EmpresaService);
  });

  it('getPublic returns defaults when setting is missing', async () => {
    siteSettings.findManyByKeys.mockResolvedValue([]);

    const result = await service.getPublic();

    expect(result.hero.imageUrl).toBe(DEFAULT_EMPRESA_CONTENT.hero.imageUrl);
    expect(result.sections).toHaveLength(
      DEFAULT_EMPRESA_CONTENT.sections.length,
    );
    expect(result.sections[0].titleColor).toBe(DEFAULT_EMPRESA_TITLE_COLOR);
  });

  it('getPublic merges stored content, sorts sections, ignores largeImageUrl', async () => {
    siteSettings.findManyByKeys.mockResolvedValue([
      {
        key: 'empresa',
        value: {
          hero: {
            imageUrl: 'https://cdn.example/hero.jpg',
            heading: 'Sobre nosotros',
            altText: 'Hero empresa',
          },
          sections: [
            {
              id: 'a',
              title: 'Misión',
              titleColor: '#ff0000',
              descriptionHtml: '<p>Misión</p>',
              largeImageUrl: 'https://cdn.example/large.jpg',
              sideImageUrl: 'https://cdn.example/side.jpg',
              sortOrder: 1,
            },
            {
              id: 'b',
              title: 'Visión',
              descriptionHtml: '<p>Visión</p>',
              sortOrder: 0,
            },
          ],
        },
      },
    ]);

    const result = await service.getPublic();

    expect(result.hero).toEqual({ imageUrl: 'https://cdn.example/hero.jpg' });
    expect(result.sections).toHaveLength(2);
    expect(result.sections[0].id).toBe('b');
    expect(result.sections[0].titleColor).toBe(DEFAULT_EMPRESA_TITLE_COLOR);
    expect(result.sections[1].titleColor).toBe('#ff0000');
    expect(result.sections[1].largeImageUrl).toBeUndefined();
    expect(result.sections[1].sideImageUrl).toBe('https://cdn.example/side.jpg');
  });

  it('upsert persists normalized content without largeImageUrl', async () => {
    siteSettings.upsert.mockResolvedValue({ key: 'empresa' });

    const result = await service.upsert({
      hero: {
        imageUrl: ' https://cdn.example/h.jpg ',
      },
      sections: [
        {
          id: 'sec-1',
          title: 'Historia',
          titleColor: '#dd3333',
          descriptionHtml: '<p>Historia</p>',
          largeImageUrl: 'https://cdn.example/l.jpg',
          sideImageUrl: '',
          sortOrder: 0,
        },
      ],
    });

    expect(siteSettings.upsert).toHaveBeenCalledWith(
      'empresa',
      expect.objectContaining({
        value: expect.objectContaining({
          hero: { imageUrl: 'https://cdn.example/h.jpg' },
          sections: expect.arrayContaining([
            expect.objectContaining({
              id: 'sec-1',
              title: 'Historia',
              titleColor: '#dd3333',
            }),
          ]),
        }),
      }),
    );
    expect(result.sections).toHaveLength(1);
    expect(result.sections[0].largeImageUrl).toBeUndefined();
    expect(result.sections[0].sideImageUrl).toBeUndefined();
  });
});
