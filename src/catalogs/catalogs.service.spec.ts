import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Category } from '../categories/entities/category.entity';
import { Catalog } from './entities/catalog.entity';
import { CatalogsService } from './catalogs.service';

describe('CatalogsService', () => {
  let service: CatalogsService;
  const catalogs = {
    findAndCount: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn((x) => x),
    save: jest.fn(),
    remove: jest.fn(),
  };
  const categories = {
    existsBy: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CatalogsService,
        { provide: getRepositoryToken(Catalog), useValue: catalogs },
        { provide: getRepositoryToken(Category), useValue: categories },
      ],
    }).compile();
    service = module.get(CatalogsService);
  });

  it('create happy path', async () => {
    categories.existsBy.mockResolvedValue(true);
    catalogs.findOne.mockResolvedValue(null);
    catalogs.save.mockResolvedValue({
      id: 1,
      categoryId: 1,
      name: 'Latex',
      slug: 'latex',
      description: null,
      imageUrl: null,
      displayOrder: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await service.create({ categoryId: 1, name: 'Latex' });
    expect(result.slug).toBe('latex');
  });

  it('create with missing category throws NotFoundException', async () => {
    categories.existsBy.mockResolvedValue(false);
    await expect(
      service.create({ categoryId: 999, name: 'X' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
