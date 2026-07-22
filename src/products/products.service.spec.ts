import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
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

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: getRepositoryToken(Product), useValue: products },
        { provide: getRepositoryToken(Catalog), useValue: catalogs },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();
    service = module.get(ProductsService);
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

  it('findBySlug throws when inactive/missing', async () => {
    products.findOne.mockResolvedValue(null);
    await expect(service.findBySlug('x')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
