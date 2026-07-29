import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BusinessException } from '../common/errors/business.exception';
import { Branch } from './entities/branch.entity';
import { BranchesService } from './branches.service';

describe('BranchesService', () => {
  let service: BranchesService;
  const branches = {
    findAndCount: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn((x) => x),
    save: jest.fn(),
    remove: jest.fn(),
  };

  const baseBranch = {
    id: 1,
    name: 'Sucursal Centro',
    addressLines: ['Calle Ayacucho 168'],
    phone: '+591 3 333-4101',
    email: 'centro@pinturas-colom.bo',
    hours: ['Lun–Vie 08:00–18:00'],
    lat: -17.7833,
    lng: -63.1829,
    imageUrl: null as string | null,
    sortOrder: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BranchesService,
        { provide: getRepositoryToken(Branch), useValue: branches },
      ],
    }).compile();
    service = module.get(BranchesService);
  });

  it('create happy path', async () => {
    branches.save.mockResolvedValue({ ...baseBranch });

    const result = await service.create({
      name: 'Sucursal Centro',
      addressLines: ['Calle Ayacucho 168'],
      phone: '+591 3 333-4101',
      email: 'centro@pinturas-colom.bo',
      hours: ['Lun–Vie 08:00–18:00'],
      lat: -17.7833,
      lng: -63.1829,
    });

    expect(branches.create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Sucursal Centro',
        addressLines: ['Calle Ayacucho 168'],
        phone: '+591 3 333-4101',
        email: 'centro@pinturas-colom.bo',
        hours: ['Lun–Vie 08:00–18:00'],
        lat: -17.7833,
        lng: -63.1829,
        imageUrl: null,
        sortOrder: 0,
      }),
    );
    expect(result.name).toBe('Sucursal Centro');
    expect(result.lat).toBe(-17.7833);
  });

  it('findAllPublic orders by sortOrder and maps meta', async () => {
    branches.findAndCount.mockResolvedValue([[{ ...baseBranch }], 1]);

    const result = await service.findAllPublic(1, 50);

    expect(branches.findAndCount).toHaveBeenCalledWith({
      order: { sortOrder: 'ASC', id: 'ASC' },
      skip: 0,
      take: 50,
    });
    expect(result.data).toHaveLength(1);
    expect(result.data[0].name).toBe('Sucursal Centro');
    expect(result.meta.total).toBe(1);
    expect(result.meta.page).toBe(1);
    expect(result.meta.limit).toBe(50);
  });

  it('update with missing id throws BusinessException', async () => {
    branches.findOne.mockResolvedValue(null);

    await expect(
      service.update(999, { name: 'X' }),
    ).rejects.toBeInstanceOf(BusinessException);
  });

  it('remove with missing id throws BusinessException', async () => {
    branches.findOne.mockResolvedValue(null);

    await expect(service.remove(999)).rejects.toBeInstanceOf(BusinessException);
  });
});
