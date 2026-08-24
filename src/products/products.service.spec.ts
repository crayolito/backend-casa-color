import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, SelectQueryBuilder } from 'typeorm';
import { Catalog } from '../catalogs/entities/catalog.entity';
import { BusinessException } from '../common/errors/business.exception';
import { ProductsService } from './products.service';
import { Product } from './entities/product.entity';

describe('ProductsService', () => {
  let service: ProductsService;
  const products = {
    findAndCount: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    remove: jest.fn(),
  };
  const catalogs = {
    existsBy: jest.fn(),
    findBy: jest.fn(),
  };
  const manager = {
    create: jest.fn((_Entity: unknown, data: unknown) => data),
    save: jest.fn(async (_Entity: unknown, data: unknown) => {
      if (Array.isArray(data)) return data;
      return { id: 10, ...(data as object) };
    }),
    delete: jest.fn(),
    findOne: jest.fn(),
    query: jest.fn(),
  };
  const dataSource = {
    transaction: jest.fn(async (fn: (m: typeof manager) => Promise<unknown>) =>
      fn(manager),
    ),
  };

  const collectedWhere: string[] = [];
  const chainable = {
    select: jest.fn().mockReturnThis(),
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
    catalogs.findBy.mockImplementation(async (where: { id?: { _value?: number[]; value?: number[] } }) => {
      const ids = where?.id?._value ?? where?.id?.value ?? [1];
      return ids.map((id: number) => ({
        id,
        name: `Cat ${id}`,
        categoryId: 1,
        category: { name: 'Pinturas' },
      }));
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: getRepositoryToken(Product), useValue: products },
        { provide: getRepositoryToken(Catalog), useValue: catalogs },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();
    service = module.get(ProductsService);

    Object.assign(service['products'], {
      createQueryBuilder: queryBuilder,
    });
    (chainable.andWhere as jest.Mock).mockImplementation((clause: string) => {
      collectedWhere.push(String(clause));
      return chainable;
    });
  });

  function productEntity(partial: Record<string, unknown> = {}) {
    return {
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
      catalogs: [{ id: 1, name: 'Cat 1', categoryId: 1, category: { name: 'Pinturas' } }],
      catalog: { id: 1, name: 'Cat 1', categoryId: 1, category: { name: 'Pinturas' } },
      ...partial,
    };
  }

  it('create happy path with nested attributes and catalogIds', async () => {
    products.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(productEntity());

    const result = await service.create({
      catalogIds: [1, 2],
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
    expect(result.catalogs.length).toBeGreaterThanOrEqual(1);
    expect(dataSource.transaction).toHaveBeenCalled();
    expect(manager.query).toHaveBeenCalled();

    const created = (manager.create as jest.Mock).mock.calls.find(
      (c) => c[0]?.name === 'Product',
    )?.[1] as { mainImageUrl?: string } | undefined;
    expect(created?.mainImageUrl).toBe(
      'https://res.cloudinary.com/demo/image/upload/v1/a.jpg',
    );
  });

  it('create accepts legacy catalogId', async () => {
    products.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(productEntity());

    const result = await service.create({
      catalogId: 1,
      title: 'Latex Premium',
      presentations: [{ value: '1 L' }],
    });

    expect(result.id).toBe(10);
  });

  it('create with section HTML + titleColor', async () => {
    products.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(
        productEntity({
          sections: [
            {
              id: 1,
              title: 'Usos',
              icon: '/img/productos/icono-usos-100px.png',
              titleColor: '#ff4b3c',
              content: '<p>Interior</p>',
              displayOrder: 0,
            },
          ],
        }),
      );

    const result = await service.create({
      catalogIds: [1],
      title: 'Latex Premium',
      sections: [
        {
          title: 'Usos',
          icon: '/img/productos/icono-usos-100px.png',
          titleColor: '#ff4b3c',
          content: '<p>Interior</p>',
        },
      ],
    });

    expect(result.sections[0].content).toBe('<p>Interior</p>');
    expect(result.sections[0].titleColor).toBe('#ff4b3c');
  });

  it('create marks first image as main when none provided', async () => {
    products.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(productEntity({ id: 11, title: 'Acrílico', slug: 'acrilico' }));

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

    const created = (manager.create as jest.Mock).mock.calls.find(
      (c) => c[0]?.name === 'Product',
    )?.[1] as { mainImageUrl?: string } | undefined;
    expect(created?.mainImageUrl).toBe('https://x/a.jpg');
  });

  it('findBySlug throws when inactive/missing', async () => {
    products.findOne.mockResolvedValue(null);
    await expect(service.findBySlug('x')).rejects.toBeInstanceOf(
      BusinessException,
    );
  });

  it('findIdBySlug returns id for inactive product (admin match)', async () => {
    products.findOne.mockResolvedValue({ id: 42 });
    await expect(service.findIdBySlug('inactive-slug')).resolves.toBe(42);
    expect(products.findOne).toHaveBeenCalledWith({
      where: { slug: 'inactive-slug' },
      select: ['id'],
    });
  });

  it('findIdBySlug returns null when missing', async () => {
    products.findOne.mockResolvedValue(null);
    await expect(service.findIdBySlug('nope')).resolves.toBeNull();
  });

  it('findAllPublic applies search + categoryId filters', async () => {
    (chainable.getManyAndCount as jest.Mock).mockResolvedValue([[], 0]);

    await service.findAllPublic(1, 20, undefined, 5, 'latex');

    expect(chainable.select).toHaveBeenCalled();
    expect(chainable.leftJoinAndSelect).not.toHaveBeenCalled();
    expect(products.find).not.toHaveBeenCalled();
    expect(
      collectedWhere.some((c) => c.includes('catalog_categories') || c.includes('category_id')),
    ).toBe(true);
    expect(collectedWhere.some((c) => c.includes('ILIKE'))).toBe(true);
  });

  it('findAllPublic filters by catalogId via product_catalogs', async () => {
    (chainable.getManyAndCount as jest.Mock).mockResolvedValue([[], 0]);

    await service.findAllPublic(1, 20, 3);

    expect(collectedWhere.some((c) => c.includes('product_catalogs'))).toBe(true);
  });

  it('findAllAdmin filters by isActive', async () => {
    (chainable.getManyAndCount as jest.Mock).mockResolvedValue([[], 0]);

    await service.findAllAdmin(1, 16, undefined, undefined, undefined, false);

    expect(chainable.where).toHaveBeenCalled();
  });

  it('findAllPublic loads relations only for page ids (no cartesian join)', async () => {
    (chainable.getManyAndCount as jest.Mock).mockResolvedValue([
      [{ id: 10 }, { id: 11 }],
      2,
    ]);
    products.find.mockResolvedValue([
      productEntity({ id: 11, title: 'B', slug: 'b' }),
      productEntity({ id: 10, title: 'A', slug: 'a' }),
    ]);

    const result = await service.findAllPublic(1, 20);

    expect(chainable.leftJoinAndSelect).not.toHaveBeenCalled();
    expect(products.find).toHaveBeenCalled();
    expect(result.data.map((p) => p.id)).toEqual([10, 11]);
    expect(result.meta.total).toBe(2);
  });

  it('findByIdAdmin returns product even if inactive', async () => {
    products.findOne.mockResolvedValue(
      productEntity({
        id: 7,
        title: 'Descontinuado',
        slug: 'descontinuado',
        isActive: false,
        presentations: [],
      }),
    );

    const result = await service.findByIdAdmin(7);

    expect(result.id).toBe(7);
    expect(result.title).toBe('Descontinuado');
  });

  it('findByIdAdmin throws NotFound when missing', async () => {
    products.findOne.mockResolvedValue(null);
    await expect(service.findByIdAdmin(999)).rejects.toBeInstanceOf(
      BusinessException,
    );
  });
});
