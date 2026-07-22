import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, SelectQueryBuilder } from 'typeorm';
import { Catalog } from '../catalogs/entities/catalog.entity';
import { ProductsService } from './products.service';
import { Product } from './entities/product.entity';

describe('ProductsService', () => {
  let service: ProductsService;
  const products = {
    findAndCount: jest.fn(),
    findOne: jest.fn(),
    remove: jest.fn(),
  };
  const catalogs = {
    existsBy: jest.fn(),
  };
  const manager = {
    create: jest.fn((_Entity: unknown, data: unknown) => data),
    save: jest.fn(async (_Entity: unknown, data: unknown) => {
      if (Array.isArray(data)) return data;
      return { id: 10, ...(data as object) };
    }),
    delete: jest.fn(),
    findOne: jest.fn(),
  };
  const dataSource = {
    transaction: jest.fn(async (fn: (m: typeof manager) => Promise<unknown>) =>
      fn(manager),
    ),
  };

  const collectedWhere: string[] = [];
  const chainable = {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    innerJoin: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockImplementation((clause: string) => {
      collectedWhere.push(String(clause));
      return chainable;
    }),
    orderBy: jest.fn().mockReturnThis(),
    addOrderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn(),
    setParameters: jest.fn().mockReturnThis(),
  } as unknown as SelectQueryBuilder<Product>;

  const queryBuilder = jest.fn(() => chainable) as unknown as jest.Mock;

  beforeEach(async () => {
    jest.clearAllMocks();
    collectedWhere.length = 0;
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: getRepositoryToken(Product), useValue: products },
        { provide: getRepositoryToken(Catalog), useValue: catalogs },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();
    service = module.get(ProductsService);

    // Re-stub createQueryBuilder after compile (instance is created by DI)
    Object.assign(service['products'], {
      createQueryBuilder: queryBuilder,
    });
    // Re-bind andWhere collector (clearAllMocks wiped the impl above)
    (chainable.andWhere as jest.Mock).mockImplementation((clause: string) => {
      collectedWhere.push(String(clause));
      return chainable;
    });
  });

  it('create happy path with nested attributes', async () => {
    catalogs.existsBy.mockResolvedValue(true);
    products.findOne
      .mockResolvedValueOnce(null) // slug check
      .mockResolvedValueOnce({
        id: 10,
        catalogId: 1,
        title: 'Latex Premium',
        slug: 'latex-premium',
        description: null,
        mainImageUrl: null,
        technicalSheetUrl: null,
        isActive: true,
        displayOrder: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        presentations: [{ id: 1, value: '1 L', displayOrder: 0 }],
        finishes: [],
        colors: [],
        sections: [],
        images: [],
      });

    const result = await service.create({
      catalogId: 1,
      title: 'Latex Premium',
      presentations: [{ value: '1 L' }],
      images: [
        {
          url: 'https://res.cloudinary.com/demo/image/upload/v1/a.jpg',
          publicId: 'casa-color/products/a',
          isMain: true,
        },
      ],
    });

    expect(result.id).toBe(10);
    expect(result.presentations).toHaveLength(1);
    expect(dataSource.transaction).toHaveBeenCalled();
    expect(manager.delete).toHaveBeenCalled();
  });

  it('create happy path with nested attributes (legacy)', async () => {
    catalogs.existsBy.mockResolvedValue(true);
    products.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        id: 10,
        catalogId: 1,
        title: 'Latex Premium',
        slug: 'latex-premium',
        description: null,
        mainImageUrl: null,
        technicalSheetUrl: null,
        isActive: true,
        displayOrder: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        presentations: [{ id: 1, value: '1 L', displayOrder: 0 }],
        finishes: [],
        colors: [],
        sections: [],
        images: [],
      });

    const result = await service.create({
      catalogId: 1,
      title: 'Latex Premium',
      presentations: [{ value: '1 L' }],
    });

    expect(result.id).toBe(10);
    expect(result.presentations).toHaveLength(1);
    expect(dataSource.transaction).toHaveBeenCalled();
  });

  it('create marks first image as main when none provided', async () => {
    catalogs.existsBy.mockResolvedValue(true);
    products.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        id: 11,
        catalogId: 1,
        title: 'Acrílico',
        slug: 'acrilico',
        description: null,
        mainImageUrl: null,
        technicalSheetUrl: null,
        isActive: true,
        displayOrder: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        presentations: [],
        finishes: [],
        colors: [],
        sections: [],
        images: [],
      });

    await service.create({
      catalogId: 1,
      title: 'Acrílico',
      images: [
        { url: 'https://x/a.jpg', publicId: 'a', isMain: false },
        { url: 'https://x/b.jpg', publicId: 'b', isMain: false },
      ],
    });

    const saved = (manager.save as jest.Mock).mock.calls.find(
      (c) => c[0]?.name === 'ProductImage',
    )?.[1] as Array<{ isMain: boolean }> | undefined;

    expect(saved).toBeDefined();
    expect(saved?.[0].isMain).toBe(true);
    expect(saved?.[1].isMain).toBe(false);
  });

  it('findBySlug throws when inactive/missing', async () => {
    products.findOne.mockResolvedValue(null);
    await expect(service.findBySlug('x')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('findAllPublic applies search + categoryId filters', async () => {
    (chainable.getManyAndCount as jest.Mock).mockResolvedValue([[], 0]);

    await service.findAllPublic(1, 20, undefined, 5, 'latex');

    const innerJoinArg = (chainable.innerJoin as jest.Mock).mock.calls[0]?.[2] ?? '';
    expect(String(innerJoinArg)).toContain('category_id');
    expect(collectedWhere.some((c) => c.includes('ILIKE'))).toBe(true);
    expect(chainable.innerJoin).toHaveBeenCalled();
  });

  it('findAllPublic skips optional filters when absent', async () => {
    (chainable.getManyAndCount as jest.Mock).mockResolvedValue([[], 0]);

    await service.findAllPublic(1, 20);

    expect(collectedWhere).toHaveLength(0);
    expect(chainable.innerJoin).not.toHaveBeenCalled();
  });

  it('findByIdAdmin returns product even if inactive', async () => {
    products.findOne.mockResolvedValue({
      id: 7,
      catalogId: 1,
      title: 'Descontinuado',
      slug: 'descontinuado',
      isActive: false,
      presentations: [],
      finishes: [],
      colors: [],
      sections: [],
      images: [],
    });

    const result = await service.findByIdAdmin(7);

    expect(result.id).toBe(7);
    expect(result.title).toBe('Descontinuado');
  });

  it('findByIdAdmin throws NotFound when missing', async () => {
    products.findOne.mockResolvedValue(null);
    await expect(service.findByIdAdmin(999)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});

