import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Category } from '../categories/entities/category.entity';
import { BusinessException } from '../common/errors/business.exception';
import { Product } from '../products/entities/product.entity';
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

  const dataSource = {
    transaction: jest.fn(),
  };

  function mockTransaction() {
    const entityManager = {
      findOne: jest.fn(),
      find: jest.fn(),
      query: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
    };
    dataSource.transaction.mockImplementation(async (cb: (em: typeof entityManager) => Promise<void>) =>
      cb(entityManager),
    );
    return entityManager;
  }

  const baseCatalog = {
    id: 1,
    categoryId: 1,
    name: 'Latex',
    slug: 'latex',
    description: null,
    imageUrl: null,
    pdfUrl: null,
    pdfButtonLabel: 'Descargar PDF',
    createdAt: new Date(),
    updatedAt: new Date(),
    extraCategories: [] as Array<{ id: number; name: string; slug: string }>,
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CatalogsService,
        { provide: getRepositoryToken(Catalog), useValue: catalogs },
        { provide: getRepositoryToken(Category), useValue: categories },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();
    service = module.get(CatalogsService);
  });

  it('create happy path', async () => {
    categories.existsBy.mockResolvedValue(true);
    catalogs.findOne
      .mockResolvedValueOnce(null) // slug check
      .mockResolvedValueOnce({ ...baseCatalog });
    catalogs.save.mockResolvedValue({ ...baseCatalog });

    const result = await service.create({ categoryId: 1, name: 'Latex' });
    expect(result.slug).toBe('latex');
    expect(result.extraCategoryIds).toEqual([]);
    expect(result.pdfButtonLabel).toBe('Descargar PDF');
    expect(result.pdfUrl).toBeNull();
  });

  it('create with pdfUrl and pdfButtonLabel', async () => {
    categories.existsBy.mockResolvedValue(true);
    const withPdf = {
      ...baseCatalog,
      pdfUrl: 'https://res.cloudinary.com/x/catalog.pdf',
      pdfButtonLabel: 'Ver catálogo',
    };
    catalogs.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(withPdf);
    catalogs.save.mockResolvedValue(withPdf);

    const result = await service.create({
      categoryId: 1,
      name: 'Latex',
      pdfUrl: 'https://res.cloudinary.com/x/catalog.pdf',
      pdfButtonLabel: 'Ver catálogo',
    });

    expect(catalogs.create).toHaveBeenCalledWith(
      expect.objectContaining({
        pdfUrl: 'https://res.cloudinary.com/x/catalog.pdf',
        pdfButtonLabel: 'Ver catálogo',
      }),
    );
    expect(result.pdfUrl).toBe('https://res.cloudinary.com/x/catalog.pdf');
    expect(result.pdfButtonLabel).toBe('Ver catálogo');
  });

  it('create with extraCategoryIds syncs M:N', async () => {
    categories.existsBy.mockResolvedValue(true);
    categories.findBy.mockResolvedValue([
      { id: 2, name: 'Exteriores', slug: 'exteriores' },
    ]);
    catalogs.findOne
      .mockResolvedValueOnce(null) // slug
      .mockResolvedValueOnce({
        ...baseCatalog,
        extraCategories: [{ id: 2, name: 'Exteriores', slug: 'exteriores' }],
      });
    catalogs.save.mockImplementation(async (entity: Catalog) => ({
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
    catalogs.save.mockResolvedValue({ ...baseCatalog, name: 'X', slug: 'x' });

    await expect(
      service.create({ categoryId: 1, name: 'X', extraCategoryIds: [99] }),
    ).rejects.toBeInstanceOf(BusinessException);
  });

  it('findAllPublic maps productsCount from loadRelationCountAndMap', async () => {
    const qb = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      loadRelationCountAndMap: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn().mockResolvedValue([
        [{ ...baseCatalog, productsCount: 7 }],
        1,
      ]),
    };
    catalogs.createQueryBuilder.mockReturnValue(qb);

    const result = await service.findAllPublic(1, 20);

    expect(qb.loadRelationCountAndMap).toHaveBeenCalledWith(
      'c.productsCount',
      'c.products',
    );
    expect(result.data[0].productsCount).toBe(7);
    expect(result.meta.total).toBe(1);
  });

  describe('remove (orphan products)', () => {
    it('CA-DEL4: promotes next catalog when removing principal', async () => {
      const em = mockTransaction();
      em.findOne
        .mockResolvedValueOnce({ id: 5, name: 'K', slug: 'k' })
        .mockResolvedValueOnce({
          id: 100,
          catalogId: 5,
          catalogs: [{ id: 5 }, { id: 6 }],
        });
      em.find.mockResolvedValue([]);
      em.query
        .mockResolvedValueOnce([{ product_id: 100 }])
        .mockResolvedValue(undefined);
      em.save.mockImplementation(async (p: Product) => p);
      em.delete.mockResolvedValue(undefined);

      await service.remove(5);

      expect(em.save).toHaveBeenCalledWith(
        expect.objectContaining({ catalogId: 6 }),
      );
      expect(em.delete).toHaveBeenCalledWith(Catalog, 5);
    });

    it('CA-DEL5: null catalog_id when last catalog removed', async () => {
      const em = mockTransaction();
      em.findOne
        .mockResolvedValueOnce({ id: 5, name: 'K', slug: 'k' })
        .mockResolvedValueOnce({
          id: 100,
          catalogId: 5,
          catalogs: [{ id: 5 }],
        });
      em.find.mockResolvedValue([]);
      em.query.mockResolvedValueOnce([{ product_id: 100 }]).mockResolvedValue(undefined);
      em.save.mockImplementation(async (p: Product) => p);
      em.delete.mockResolvedValue(undefined);

      await service.remove(5);

      expect(em.save).toHaveBeenCalledWith(
        expect.objectContaining({ catalogId: null }),
      );
    });

    it('throws when catalog not found', async () => {
      const em = mockTransaction();
      em.findOne.mockResolvedValueOnce(null);

      await expect(service.remove(999)).rejects.toBeInstanceOf(
        BusinessException,
      );
    });
  });
});
