import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BusinessException } from '../common/errors/business.exception';
import { CategoriesService } from './categories.service';
import { Category } from './entities/category.entity';

describe('CategoriesService', () => {
  let service: CategoriesService;
  const categories = {
    findAndCount: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn((x) => x),
    save: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        { provide: getRepositoryToken(Category), useValue: categories },
      ],
    }).compile();

    service = module.get(CategoriesService);
  });

  it('create happy path', async () => {
    categories.findOne.mockResolvedValue(null);
    categories.save.mockResolvedValue({
      id: 1,
      name: 'Pinturas',
      slug: 'pinturas',
      shortDescription: 'Para muros',
      description: null,
      imageUrl: null,
      displayOrder: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await service.create({
      name: 'Pinturas',
      shortDescription: 'Para muros',
    });
    expect(result.slug).toBe('pinturas');
    expect(result.name).toBe('Pinturas');
    expect(result.shortDescription).toBe('Para muros');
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
});
