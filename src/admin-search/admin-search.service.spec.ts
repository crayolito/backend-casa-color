import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AdminSearchService } from './admin-search.service';
import { Catalog } from '../catalogs/entities/catalog.entity';
import { Category } from '../categories/entities/category.entity';
import { Product } from '../products/entities/product.entity';

describe('AdminSearchService', () => {
  let service: AdminSearchService;

  const products = { find: jest.fn() };
  const catalogs = { find: jest.fn() };
  const categories = { find: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminSearchService,
        { provide: getRepositoryToken(Product), useValue: products },
        { provide: getRepositoryToken(Catalog), useValue: catalogs },
        { provide: getRepositoryToken(Category), useValue: categories },
      ],
    }).compile();

    service = module.get(AdminSearchService);
  });

  it('returns empty arrays when q is empty', async () => {
    const result = await service.search('');
    expect(result).toEqual({ products: [], catalogs: [], categories: [] });
    expect(products.find).not.toHaveBeenCalled();
  });

  it('returns empty arrays when q has fewer than 2 characters', async () => {
    const result = await service.search('a');
    expect(result).toEqual({ products: [], catalogs: [], categories: [] });
    expect(products.find).not.toHaveBeenCalled();
  });

  it('searches all entity types and maps hits', async () => {
    products.find.mockResolvedValue([
      { id: 1, title: 'Látex blanco', slug: 'latex-blanco', isActive: false },
    ]);
    catalogs.find.mockResolvedValue([
      { id: 2, name: 'Interiores', slug: 'interiores' },
    ]);
    categories.find.mockResolvedValue([
      { id: 3, name: 'Pinturas', slug: 'pinturas' },
    ]);

    const result = await service.search('la');

    expect(products.find).toHaveBeenCalledWith(
      expect.objectContaining({ take: 5 }),
    );
    expect(catalogs.find).toHaveBeenCalled();
    expect(categories.find).toHaveBeenCalled();
    expect(result).toEqual({
      products: [
        { id: 1, title: 'Látex blanco', slug: 'latex-blanco', isActive: false },
      ],
      catalogs: [{ id: 2, name: 'Interiores', slug: 'interiores' }],
      categories: [{ id: 3, name: 'Pinturas', slug: 'pinturas' }],
    });
  });
});
