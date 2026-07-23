import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Category } from '../categories/entities/category.entity';
import { BusinessException } from '../common/errors/business.exception';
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
    createQueryBuilder: jest.fn(),
  };
  const categories = {
    existsBy: jest.fn(),
    findBy: jest.fn(),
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
    catalogs.findOne
      .mockResolvedValueOnce(null) // slug check
      .mockResolvedValueOnce({
        id: 1,
        categoryId: 1,
        name: 'Latex',
        slug: 'latex',
        description: null,
        imageUrl: null,
        displayOrder: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        extraCategories: [],
      });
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
      extraCategories: [],
    });

    const result = await service.create({ categoryId: 1, name: 'Latex' });
    expect(result.slug).toBe('latex');
    expect(result.extraCategoryIds).toEqual([]);
  });

  it('create with extraCategoryIds syncs M:N', async () => {
    categories.existsBy.mockResolvedValue(true);
    categories.findBy.mockResolvedValue([
      { id: 2, name: 'Exteriores', slug: 'exteriores' },
    ]);
    catalogs.findOne
      .mockResolvedValueOnce(null) // slug
      .mockResolvedValueOnce({
        id: 1,
        categoryId: 1,
        name: 'Latex',
        slug: 'latex',
        description: null,
        imageUrl: null,
        displayOrder: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        extraCategories: [{ id: 2, name: 'Exteriores', slug: 'exteriores' }],
      });
    catalogs.save.mockImplementation(async (entity: Catalog) => ({
      id: 1,
      ...entity,
    }));

    const result = await service.create({
      categoryId: 1,
      name: 'Latex',
      extraCategoryIds: [2, 1], // 1 = principal, se filtra
    });

    expect(categories.findBy).toHaveBeenCalled();
    expect(result.extraCategoryIds).toEqual([2]);
  });

  it('create with missing category throws BusinessException', async () => {
    categories.existsBy.mockResolvedValue(false);
    await expect(
      service.create({ categoryId: 999, name: 'X' }),
    ).rejects.toBeInstanceOf(BusinessException);
  });

  it('create with missing extra category throws BusinessException', async () => {
    categories.existsBy.mockResolvedValue(true);
    categories.findBy.mockResolvedValue([]); // none found
    catalogs.findOne.mockResolvedValue(null);
    catalogs.save.mockResolvedValue({
      id: 1,
      categoryId: 1,
      name: 'X',
      slug: 'x',
      description: null,
      imageUrl: null,
      displayOrder: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
      extraCategories: [],
    });

    await expect(
      service.create({ categoryId: 1, name: 'X', extraCategoryIds: [99] }),
    ).rejects.toBeInstanceOf(BusinessException);
  });
});
