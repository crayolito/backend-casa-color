import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BusinessException } from '../common/errors/business.exception';
import { Catalog } from '../catalogs/entities/catalog.entity';
import { Product } from '../products/entities/product.entity';
import { CategoriesService } from './categories.service';
import { Category } from './entities/category.entity';

describe('CategoriesService', () => {
  let service: CategoriesService;
  const categories = {
    findAndCount: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn((x) => x),
    save: jest.fn(),
    remove: jest.fn(),
    createQueryBuilder: jest.fn(),
    manager: {
      transaction: jest.fn(),
    },
  };
  const catalogs = {
    createQueryBuilder: jest.fn(),
  };
  const products = {
    createQueryBuilder: jest.fn(),
    find: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        { provide: getRepositoryToken(Category), useValue: categories },
        { provide: getRepositoryToken(Catalog), useValue: catalogs },
        { provide: getRepositoryToken(Product), useValue: products },
      ],
    }).compile();

    service = module.get(CategoriesService);
  });

  function emptyCatalogsQb() {
    return {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      orWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([]),
    };
  }

  it('create happy path with description and description2', async () => {
    categories.findOne.mockResolvedValue(null);
    categories.save.mockResolvedValue({
      id: 1,
      name: 'Pinturas',
      slug: 'pinturas',
      description: '<p>Desc 1</p>',
      description2: '<ul><li>Item</li></ul>',
      coverImageUrl: null,
      cardImageUrl: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await service.create({
      name: 'Pinturas',
      description: '<p>Desc 1</p>',
      description2: '<ul><li>Item</li></ul>',
    });
    expect(result.slug).toBe('pinturas');
    expect(result.name).toBe('Pinturas');
    expect(result.description).toBe('<p>Desc 1</p>');
    expect(result.description2).toBe('<ul><li>Item</li></ul>');
    expect(categories.create).toHaveBeenCalledWith(
      expect.objectContaining({
        description: '<p>Desc 1</p>',
        description2: '<ul><li>Item</li></ul>',
      }),
    );
  });

  it('update persists description2', async () => {
    const entity = {
      id: 1,
      name: 'Pinturas',
      slug: 'pinturas',
      description: '<p>A</p>',
      description2: null,
      coverImageUrl: null,
      cardImageUrl: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    categories.findOne.mockResolvedValue(entity);
    categories.save.mockImplementation(async (row) => row);

    const result = await service.update(1, {
      description2: '<p>Segunda</p>',
    });
    expect(result.description2).toBe('<p>Segunda</p>');
  });

  it('create with taken slug throws BusinessException', async () => {
    categories.findOne.mockResolvedValue({ id: 99, slug: 'pinturas' });
    await expect(
      service.create({ name: 'Pinturas', slug: 'pinturas' }),
    ).rejects.toBeInstanceOf(BusinessException);
  });

  it('findBySlug throws BusinessException when missing', async () => {
    categories.findOne.mockResolvedValue(null);
    await expect(service.findBySlug('missing')).rejects.toBeInstanceOf(
      BusinessException,
    );
  });

  it('findBySlugWithCatalogs happy path returns catalogs and products', async () => {
    const now = new Date();
    categories.findOne.mockResolvedValue({
      id: 1,
      name: 'Decoración',
      slug: 'decoracion',
      description: '<p>Uno</p>',
      description2: '<p>Dos</p>',
      coverImageUrl: '/cover.jpg',
      cardImageUrl: '/card.jpg',
      createdAt: now,
      updatedAt: now,
    });
    catalogs.createQueryBuilder.mockReturnValue({
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      orWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([
        {
          id: 10,
          categoryId: 1,
          name: 'Cat A',
          slug: 'cat-a',
          imageUrl: '/cat.jpg',
          extraCategories: [],
        },
      ]),
    });
    products.createQueryBuilder.mockReturnValue({
      innerJoin: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue([]),
    });
    products.find.mockResolvedValue([
      {
        id: 100,
        title: 'Producto X',
        slug: 'producto-x',
        catalogId: 10,
        displayOrder: 0,
      },
    ]);

    const result = await service.findBySlugWithCatalogs('decoracion');
    expect(result.slug).toBe('decoracion');
    expect(result.description).toBe('<p>Uno</p>');
    expect(result.description2).toBe('<p>Dos</p>');
    expect(result.catalogs).toHaveLength(1);
    expect(result.catalogs[0]).toMatchObject({
      id: 10,
      name: 'Cat A',
      slug: 'cat-a',
      products: [{ id: 100, title: 'Producto X', slug: 'producto-x' }],
    });
  });

  it('findBySlugWithCatalogs throws 404 when missing', async () => {
    categories.findOne.mockResolvedValue(null);
    await expect(
      service.findBySlugWithCatalogs('missing'),
    ).rejects.toBeInstanceOf(BusinessException);
  });

  it('getCatalogTreesForCategoryIds returns empty map for empty ids', async () => {
    const result = await service.getCatalogTreesForCategoryIds([]);
    expect(result.size).toBe(0);
    expect(catalogs.createQueryBuilder).not.toHaveBeenCalled();
  });

  it('getCatalogTreesForCategoryIds loads trees', async () => {
    catalogs.createQueryBuilder.mockReturnValue(emptyCatalogsQb());
    const result = await service.getCatalogTreesForCategoryIds([1, 2]);
    expect(result.get(1)).toEqual([]);
    expect(result.get(2)).toEqual([]);
  });

  function mockTransaction() {
    const entityManager = {
      findOne: jest.fn(),
      find: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
      createQueryBuilder: jest.fn(),
    };
    categories.manager.transaction.mockImplementation(
      async (cb: (em: typeof entityManager) => Promise<void>) => cb(entityManager),
    );
    return entityManager;
  }

  describe('remove (orphan catalogs)', () => {
    it('CA-DEL1: nulls category_id when only principal', async () => {
      const em = mockTransaction();
      em.findOne.mockResolvedValueOnce({ id: 1, name: 'A', slug: 'a' });
      const catalog = {
        id: 10,
        categoryId: 1,
        extraCategories: [] as Category[],
      };
      em.createQueryBuilder.mockReturnValue({
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        orWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([catalog]),
      });
      em.save.mockImplementation(async (c: Catalog) => c);
      em.delete.mockResolvedValue(undefined);

      await service.remove(1);

      expect(em.save).toHaveBeenCalledWith(
        expect.objectContaining({ categoryId: null, extraCategories: [] }),
      );
      expect(em.delete).toHaveBeenCalledWith(Category, 1);
    });

    it('CA-DEL2: promotes first extra when principal removed', async () => {
      const em = mockTransaction();
      em.findOne
        .mockResolvedValueOnce({ id: 1, name: 'A', slug: 'a' })
        .mockResolvedValueOnce([{ id: 2 }, { id: 3 }]);
      const catalog = {
        id: 10,
        categoryId: 1,
        extraCategories: [
          { id: 2, name: 'B', slug: 'b' },
          { id: 3, name: 'C', slug: 'c' },
        ],
      };
      em.createQueryBuilder.mockReturnValue({
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        orWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([catalog]),
      });
      em.find.mockResolvedValue([
        { id: 2, name: 'B', slug: 'b' },
        { id: 3, name: 'C', slug: 'c' },
      ]);
      em.save.mockImplementation(async (c: Catalog) => c);
      em.delete.mockResolvedValue(undefined);

      await service.remove(1);

      expect(em.save).toHaveBeenCalledWith(
        expect.objectContaining({
          categoryId: 2,
          extraCategories: [expect.objectContaining({ id: 3 })],
        }),
      );
    });

    it('CA-DEL3: removes extra only, keeps principal', async () => {
      const em = mockTransaction();
      em.findOne
        .mockResolvedValueOnce({ id: 3, name: 'C', slug: 'c' })
        .mockResolvedValueOnce([{ id: 2 }]);
      const catalog = {
        id: 10,
        categoryId: 1,
        extraCategories: [
          { id: 2, name: 'B', slug: 'b' },
          { id: 3, name: 'C', slug: 'c' },
        ],
      };
      em.createQueryBuilder.mockReturnValue({
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        orWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([catalog]),
      });
      em.find.mockResolvedValue([{ id: 2, name: 'B', slug: 'b' }]);
      em.save.mockImplementation(async (c: Catalog) => c);
      em.delete.mockResolvedValue(undefined);

      await service.remove(3);

      expect(em.save).toHaveBeenCalledWith(
        expect.objectContaining({
          categoryId: 1,
          extraCategories: [expect.objectContaining({ id: 2 })],
        }),
      );
    });
  });
});
