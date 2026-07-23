import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BusinessException } from '../common/errors/business.exception';
import { SiteSetting } from './entities/site-setting.entity';
import { SiteSettingsService } from './site-settings.service';

describe('SiteSettingsService', () => {
  let service: SiteSettingsService;
  const settings = {
    findOne: jest.fn(),
    create: jest.fn((x) => x),
    save: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SiteSettingsService,
        { provide: getRepositoryToken(SiteSetting), useValue: settings },
      ],
    }).compile();
    service = module.get(SiteSettingsService);
  });

  it('upsert creates when missing', async () => {
    settings.findOne.mockResolvedValue(null);
    settings.save.mockResolvedValue({
      key: 'contacto',
      value: { email: 'a@b.com' },
      updatedAt: new Date(),
    });

    const result = await service.upsert('contacto', {
      value: { email: 'a@b.com' },
    });
    expect(result.key).toBe('contacto');
  });

  it('findByKey throws BusinessException', async () => {
    settings.findOne.mockResolvedValue(null);
    await expect(service.findByKey('missing')).rejects.toBeInstanceOf(
      BusinessException,
    );
  });
});
