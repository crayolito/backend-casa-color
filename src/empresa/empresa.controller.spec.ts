import { Test, TestingModule } from '@nestjs/testing';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { DEFAULT_EMPRESA_CONTENT } from './empresa.defaults';
import { EmpresaController } from './empresa.controller';
import { EmpresaService } from './empresa.service';

describe('EmpresaController', () => {
  let controller: EmpresaController;
  const empresaService = {
    getPublic: jest.fn(),
    upsert: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EmpresaController],
      providers: [{ provide: EmpresaService, useValue: empresaService }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = module.get(EmpresaController);
  });

  it('GET public/empresa returns content', async () => {
    empresaService.getPublic.mockResolvedValue(DEFAULT_EMPRESA_CONTENT);
    const res = await controller.getPublic();
    expect(res.data).toEqual(DEFAULT_EMPRESA_CONTENT);
  });

  it('PUT admin/empresa delegates to service', async () => {
    const body = structuredClone(DEFAULT_EMPRESA_CONTENT);
    empresaService.upsert.mockResolvedValue(body);
    const res = await controller.upsert(body);
    expect(empresaService.upsert).toHaveBeenCalledWith(body);
    expect(res.data).toEqual(body);
  });
});
