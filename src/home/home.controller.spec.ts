import { Test, TestingModule } from '@nestjs/testing';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { HomeController } from './home.controller';
import { HomeService } from './home.service';
import { DEFAULT_HOME_HEADER } from './home.defaults';

describe('HomeController', () => {
  let controller: HomeController;
  const homeService = {
    getAggregatedHome: jest.fn(),
    upsertSection: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HomeController],
      providers: [{ provide: HomeService, useValue: homeService }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = module.get(HomeController);
  });

  it('GET public/home returns aggregated data', async () => {
    homeService.getAggregatedHome.mockResolvedValue({
      header: DEFAULT_HOME_HEADER,
      banner: { autoplay: true, intervalMs: 4000, slides: [] },
      findProduct: { title: 'x' },
      categories: { title: 'y', items: [] },
      footer: {
        social: {
          instagram: { show: false },
          tiktok: { show: false },
          facebook: { show: false },
        },
        copyright: { text: '©', designBy: 'Crayolito' },
      },
      floating: { whatsapp: { enabled: false } },
      nav: { items: [] },
    });

    const res = await controller.getHome();
    expect(res.data.header).toEqual(DEFAULT_HOME_HEADER);
  });

  it('PUT admin/home/:section delegates to service', async () => {
    homeService.upsertSection.mockResolvedValue({
      key: 'home.header',
      value: DEFAULT_HOME_HEADER,
      updatedAt: new Date(),
    });
    const res = await controller.upsertSection(
      'header',
      DEFAULT_HOME_HEADER as unknown as Record<string, unknown>,
    );
    expect(homeService.upsertSection).toHaveBeenCalledWith(
      'header',
      DEFAULT_HOME_HEADER,
    );
    expect(res.data.key).toBe('home.header');
  });
});
