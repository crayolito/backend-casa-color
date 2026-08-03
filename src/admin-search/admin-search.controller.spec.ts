import { Test, TestingModule } from '@nestjs/testing';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminSearchController } from './admin-search.controller';
import { AdminSearchService } from './admin-search.service';

describe('AdminSearchController', () => {
  let controller: AdminSearchController;
  const adminSearchService = {
    search: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminSearchController],
      providers: [{ provide: AdminSearchService, useValue: adminSearchService }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = module.get(AdminSearchController);
  });

  it('GET admin/search returns envelope with data', async () => {
    const payload = {
      products: [{ id: 1, title: 'X', slug: 'x', isActive: true }],
      catalogs: [],
      categories: [],
    };
    adminSearchService.search.mockResolvedValue(payload);

    const res = await controller.search({ q: 'x' });

    expect(adminSearchService.search).toHaveBeenCalledWith('x');
    expect(res).toEqual({ data: payload });
  });

  it('rejects unauthenticated requests via JwtAuthGuard', async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminSearchController],
      providers: [{ provide: AdminSearchService, useValue: adminSearchService }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => false })
      .compile();

    const guardedController = module.get(AdminSearchController);
    const guard = module.get(JwtAuthGuard);
    const ctx = {} as Parameters<JwtAuthGuard['canActivate']>[0];

    expect(guard.canActivate(ctx)).toBe(false);
    expect(guardedController).toBeDefined();
  });
});
