import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { HttpStatus } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { QueryFailedError } from 'typeorm';
import { CategoriesService } from '../categories/categories.service';
import { CatalogsService } from '../catalogs/catalogs.service';
import { ProductsService } from '../products/products.service';
import { BusinessException } from '../common/errors/business.exception';
import { ErrorCodes } from '../common/errors/error-codes';
import { BulkDataService } from './bulk-data.service';
import {
  BULK_ENTITIES,
  BulkEntity,
  DATA_SHEET_NAMES_ES,
  HEADERS_BY_ENTITY,
  HEADERS_BY_SHEET,
  LEEME_SHEET_NAME,
  MAX_FILE_BYTES,
  SHEET_NAMES,
} from './bulk-sheet.constants';
import { normalizeBulkCommand } from './bulk-command';

describe('normalizeBulkCommand', () => {
  it('defaults empty to MERGE', () => {
    expect(normalizeBulkCommand('')).toBe('MERGE');
    expect(normalizeBulkCommand(undefined)).toBe('MERGE');
    expect(normalizeBulkCommand('  ')).toBe('MERGE');
  });

  it('accepts known commands case-insensitive', () => {
    expect(normalizeBulkCommand('new')).toBe('NEW');
    expect(normalizeBulkCommand('DELETE')).toBe('DELETE');
  });

  it('returns null for REPLACE / unknown', () => {
    expect(normalizeBulkCommand('REPLACE')).toBeNull();
    expect(normalizeBulkCommand('FOO')).toBeNull();
  });
});

describe('BulkDataService', () => {
  let service: BulkDataService;
  let bulkDeleteEnabled = false;

  const categories = {
    findIdBySlug: jest.fn(),
    findAllPublic: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };
  const catalogs = {
    findIdBySlug: jest.fn(),
    findAllPublic: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };
  const products = {
    findIdBySlug: jest.fn(),
    findAllAdmin: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    bulkDeleteEnabled = false;
    categories.findAllPublic.mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 100, total: 0, totalPages: 0 },
    });
    catalogs.findAllPublic.mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 100, total: 0, totalPages: 0 },
    });
    products.findAllAdmin.mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 100, total: 0, totalPages: 0 },
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BulkDataService,
        { provide: CategoriesService, useValue: categories },
        { provide: CatalogsService, useValue: catalogs },
        { provide: ProductsService, useValue: products },
        {
          provide: ConfigService,
          useValue: {
            get: (key: string) =>
              key === 'BULK_DELETE_ENABLED' ? bulkDeleteEnabled : undefined,
          },
        },
      ],
    }).compile();

    service = module.get(BulkDataService);
  });

  async function buildLegacyWorkbook(
    sheets: Partial<
      Record<(typeof SHEET_NAMES)[number], Array<Record<string, string>>>
    >,
  ): Promise<Buffer> {
    const wb = new ExcelJS.Workbook();
    for (const name of SHEET_NAMES) {
      const ws = wb.addWorksheet(name);
      ws.addRow([...HEADERS_BY_SHEET[name]]);
      for (const row of sheets[name] ?? []) {
        const headers = HEADERS_BY_SHEET[name];
        ws.addRow(headers.map((h) => row[h] ?? ''));
      }
    }
    return Buffer.from(await wb.xlsx.writeBuffer());
  }

  async function buildEntityWorkbook(
    entity: BulkEntity,
    rows: Array<Record<string, string>>,
  ): Promise<Buffer> {
    const wb = new ExcelJS.Workbook();
    wb.addWorksheet(LEEME_SHEET_NAME).addRow(['Instrucciones']);
    const ws = wb.addWorksheet(DATA_SHEET_NAMES_ES[entity]);
    ws.addRow([...HEADERS_BY_ENTITY[entity]]);
    for (const row of rows) {
      ws.addRow(HEADERS_BY_ENTITY[entity].map((h) => row[h] ?? ''));
    }
    return Buffer.from(await wb.xlsx.writeBuffer());
  }

  function asMulter(buffer: Buffer, name = 'data.xlsx'): Express.Multer.File {
    return {
      fieldname: 'file',
      originalname: name,
      encoding: '7bit',
      mimetype:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      size: buffer.length,
      buffer,
      destination: '',
      filename: name,
      path: '',
      stream: null as never,
    };
  }

  describe('template / export legacy (Paso 1)', () => {
    it('buildTemplate has 3 sheets and allowlist headers (CA-B1)', async () => {
      const buf = await service.buildTemplate();
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(buf as unknown as ExcelJS.Buffer);
      expect(wb.worksheets.map((w) => w.name)).toEqual([...SHEET_NAMES]);
      for (const name of SHEET_NAMES) {
        const sheet = wb.getWorksheet(name)!;
        const headers: string[] = [];
        sheet.getRow(1).eachCell((c) => headers.push(String(c.value)));
        expect(headers).toEqual([...HEADERS_BY_SHEET[name]]);
        expect(sheet.rowCount).toBe(1);
      }
    });

    it('buildExport fills rows from services and does not mutate (CA-B2/B3)', async () => {
      categories.findAllPublic.mockResolvedValue({
        data: [
          {
            id: 1,
            name: 'Pinturas',
            slug: 'pinturas',
            description: 'd',
            description2: null,
            coverImageUrl: null,
            cardImageUrl: null,
          },
        ],
        meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
      });
      catalogs.findAllPublic.mockResolvedValue({
        data: [
          {
            id: 10,
            name: 'Latex',
            slug: 'latex',
            category: { id: 1, name: 'Pinturas', slug: 'pinturas' },
            description: null,
            imageUrl: null,
            pdfUrl: null,
            pdfButtonLabel: 'PDF',
            extraCategories: [],
          },
        ],
        meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
      });
      products.findAllAdmin.mockResolvedValue({
        data: [
          {
            id: 100,
            catalogId: 10,
            catalogs: [
              {
                id: 10,
                name: 'Latex',
                slug: 'latex',
                categoryId: 1,
                categoryName: 'Pinturas',
                categorySlug: 'pinturas',
              },
            ],
            title: 'Producto',
            slug: 'producto',
            description: null,
            mainImageUrl: null,
            technicalSheetUrl: null,
            isActive: false,
            displayOrder: 0,
          },
        ],
        meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
      });

      const buf = await service.buildExport();
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(buf as unknown as ExcelJS.Buffer);
      expect(wb.getWorksheet('Categories')!.rowCount).toBe(2);
      expect(wb.getWorksheet('Catalogs')!.rowCount).toBe(2);
      expect(wb.getWorksheet('Products')!.getRow(2).getCell(2).value).toBe(
        'producto',
      );
      expect(wb.getWorksheet('Products')!.getRow(2).getCell(7).value).toBe(
        'FALSE',
      );

      expect(categories.create).not.toHaveBeenCalled();
      expect(categories.update).not.toHaveBeenCalled();
      expect(categories.remove).not.toHaveBeenCalled();
      expect(catalogs.create).not.toHaveBeenCalled();
      expect(products.create).not.toHaveBeenCalled();
    });
  });

  describe('template / export por entidad (v2)', () => {
    it.each(BULK_ENTITIES)(
      'buildTemplate(%s) has LEEME + headers ES + fila ejemplo',
      async (entity) => {
        const buf = await service.buildTemplate(entity);
        const wb = new ExcelJS.Workbook();
        await wb.xlsx.load(buf as unknown as ExcelJS.Buffer);
        expect(wb.getWorksheet(LEEME_SHEET_NAME)).toBeDefined();
        const dataSheet = wb.getWorksheet(DATA_SHEET_NAMES_ES[entity])!;
        const headers: string[] = [];
        dataSheet.getRow(1).eachCell((c) => headers.push(String(c.value)));
        expect(headers).toEqual([...HEADERS_BY_ENTITY[entity]]);
        expect(dataSheet.getRow(2).getCell(1).value).toBe('IGNORE');
        expect(dataSheet.rowCount).toBe(2);
      },
    );

    it('buildExport(products) usa slugs de catálogos múltiples', async () => {
      products.findAllAdmin.mockResolvedValue({
        data: [
          {
            id: 1,
            catalogId: 10,
            catalogs: [
              { id: 10, slug: 'principal', name: 'P', categoryId: 1, categoryName: 'C' },
              { id: 11, slug: 'secundario', name: 'S', categoryId: 1, categoryName: 'C' },
            ],
            title: 'Prod',
            slug: 'prod',
            description: null,
            mainImageUrl: null,
            technicalSheetUrl: null,
            isActive: true,
            displayOrder: 1,
          },
        ],
        meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
      });
      const buf = await service.buildExport('products');
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(buf as unknown as ExcelJS.Buffer);
      const sheet = wb.getWorksheet(DATA_SHEET_NAMES_ES.products)!;
      expect(sheet.getRow(2).getCell(4).value).toBe('principal,secundario');
    });

    it('buildExport(products) convierte descripcion HTML a rich text', async () => {
      products.findAllAdmin.mockResolvedValue({
        data: [
          {
            id: 1,
            catalogId: 10,
            catalogs: [{ id: 10, slug: 'cat', name: 'C', categoryId: 1, categoryName: 'X' }],
            title: 'Prod',
            slug: 'prod',
            description:
              '<p>Ideal para <strong>interiores</strong> y <em>exteriores</em>.</p><ul><li>Lavable</li></ul>',
            mainImageUrl: null,
            technicalSheetUrl: null,
            isActive: true,
            displayOrder: 0,
          },
        ],
        meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
      });
      const buf = await service.buildExport('products');
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(buf as unknown as ExcelJS.Buffer);
      const sheet = wb.getWorksheet(DATA_SHEET_NAMES_ES.products)!;
      const value = sheet.getRow(2).getCell(5).value;
      expect(value).toEqual(
        expect.objectContaining({
          richText: expect.arrayContaining([
            expect.objectContaining({ text: 'interiores', font: expect.objectContaining({ bold: true }) }),
          ]),
        }),
      );
      // El texto completo se preserva sin tags HTML
      const flat = (value as { richText: Array<{ text: string }> }).richText
        .map((r) => r.text)
        .join('');
      expect(flat).toContain('Ideal para interiores y exteriores.');
      expect(flat).toContain('• Lavable');
      expect(flat).not.toContain('<p>');
    });
  });

  describe('import file validation (CA-A3)', () => {
    it('rejects non-xlsx', async () => {
      await expect(
        service.importFile(asMulter(Buffer.from('not-xlsx'), 'x.csv')),
      ).rejects.toMatchObject({ code: ErrorCodes.BULK_FILE_INVALID });
    });

    it('rejects oversized file', async () => {
      const big = Buffer.alloc(MAX_FILE_BYTES + 1);
      await expect(service.importFile(asMulter(big))).rejects.toMatchObject({
        code: ErrorCodes.BULK_FILE_TOO_LARGE,
      });
    });

    it('rejects >5000 rows before mutate', async () => {
      const many = Array.from({ length: 5001 }, (_, i) => ({
        Command: 'IGNORE',
        Slug: `s-${i}`,
      }));
      const buf = await buildLegacyWorkbook({ Categories: many });
      await expect(service.importFile(asMulter(buf))).rejects.toMatchObject({
        code: ErrorCodes.BULK_ROW_LIMIT_EXCEEDED,
      });
      expect(categories.create).not.toHaveBeenCalled();
    });
  });

  describe('import commands (CA-T1/T2)', () => {
    it('NEW/MERGE/UPDATE/IGNORE on Categories (legacy EN)', async () => {
      categories.findIdBySlug
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(5)
        .mockResolvedValueOnce(9);
      categories.create.mockResolvedValue({});
      categories.update.mockResolvedValue({});

      const buf = await buildLegacyWorkbook({
        Categories: [
          { Command: 'NEW', Slug: 'a', Name: 'A' },
          { Command: 'MERGE', Slug: 'b', Name: 'B' },
          { Command: 'UPDATE', Slug: 'c', Name: 'C' },
          { Command: 'IGNORE', Slug: 'd', Name: 'D' },
        ],
      });
      const result = await service.importFile(asMulter(buf));
      expect(result.summary.succeeded).toBe(3);
      expect(result.summary.skipped).toBe(1);
      expect(categories.create).toHaveBeenCalledTimes(2);
      expect(categories.update).toHaveBeenCalledTimes(1);
      expect(categories.remove).not.toHaveBeenCalled();
    });

    it('import categories con headers ES por entidad', async () => {
      categories.findIdBySlug.mockReset();
      categories.create.mockReset();
      categories.findIdBySlug.mockResolvedValue(null);
      categories.create.mockResolvedValue({});

      const buf = await buildEntityWorkbook('categories', [
        { comando: 'NEW', slug: 'nueva', nombre: 'Nueva' },
      ]);
      const result = await service.importEntityFile('categories', asMulter(buf));
      expect(result.summary.succeeded).toBe(1);
      expect(categories.create).toHaveBeenCalledWith(
        expect.objectContaining({ slug: 'nueva', name: 'Nueva' }),
      );
    });

    it('errors: NEW slug taken, UPDATE missing, invalid command, parent missing', async () => {
      categories.findIdBySlug.mockReset();
      categories.findIdBySlug.mockImplementation(async (slug: string) => {
        if (slug === 'taken') return 1;
        if (slug === 'nope') return null;
        return null;
      });
      catalogs.findIdBySlug.mockResolvedValue(null);

      const buf = await buildLegacyWorkbook({
        Categories: [
          { Command: 'NEW', Slug: 'taken', Name: 'X' },
          { Command: 'UPDATE', Slug: 'missing', Name: 'Y' },
          { Command: 'REPLACE', Slug: 'z', Name: 'Z' },
        ],
        Catalogs: [
          {
            Command: 'NEW',
            Slug: 'cat',
            Name: 'Cat',
            CategorySlugs: 'nope',
          },
        ],
      });
      const result = await service.importFile(asMulter(buf));
      expect(result.summary.failed).toBeGreaterThanOrEqual(3);
      expect(result.rows.map((r) => r.code)).toEqual(
        expect.arrayContaining([
          ErrorCodes.SLUG_TAKEN,
          ErrorCodes.CATEGORY_NOT_FOUND,
          ErrorCodes.BULK_INVALID_COMMAND,
        ]),
      );
      expect(categories.create).not.toHaveBeenCalled();
      expect(catalogs.create).not.toHaveBeenCalled();
    });

    it('Catalogs NEW with parent + Products MERGE create (legacy)', async () => {
      categories.findIdBySlug.mockResolvedValue(1);
      catalogs.findIdBySlug
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(20);
      products.findIdBySlug.mockResolvedValue(null);
      catalogs.create.mockResolvedValue({ id: 20 });
      products.create.mockResolvedValue({});

      const buf = await buildLegacyWorkbook({
        Catalogs: [
          {
            Command: 'NEW',
            Slug: 'latex',
            Name: 'Latex',
            CategorySlugs: 'pinturas',
          },
        ],
        Products: [
          {
            Command: 'MERGE',
            Slug: 'prod-1',
            Title: 'Prod',
            CatalogSlugs: 'latex',
          },
        ],
      });
      const result = await service.importFile(asMulter(buf));
      expect(result.summary.failed).toBe(0);
      expect(catalogs.create).toHaveBeenCalled();
      expect(products.create).toHaveBeenCalledWith(
        expect.objectContaining({
          slug: 'prod-1',
          title: 'Prod',
          catalogIds: [20],
        }),
      );
    });

    it('Products import con catálogos múltiples por slug (ES)', async () => {
      catalogs.findIdBySlug.mockReset();
      products.findIdBySlug.mockReset();
      products.create.mockReset();
      catalogs.findIdBySlug
        .mockResolvedValueOnce(10)
        .mockResolvedValueOnce(11);
      products.findIdBySlug.mockResolvedValue(null);
      products.create.mockResolvedValue({});

      const buf = await buildEntityWorkbook('products', [
        {
          comando: 'NEW',
          slug: 'p1',
          titulo: 'Producto',
          catalogos_slug: 'catalogo-principal,catalogo-extra',
        },
      ]);
      const result = await service.importEntityFile('products', asMulter(buf));
      expect(result.summary.succeeded).toBe(1);
      expect(products.create).toHaveBeenCalledWith(
        expect.objectContaining({
          catalogIds: [10, 11],
        }),
      );
    });

    it('Products import rechaza slug inexistente', async () => {
      catalogs.findIdBySlug.mockReset();
      products.findIdBySlug.mockReset();
      products.create.mockReset();
      catalogs.findIdBySlug.mockResolvedValue(null);
      products.findIdBySlug.mockResolvedValue(null);

      const buf = await buildEntityWorkbook('products', [
        {
          comando: 'NEW',
          slug: 'p2',
          titulo: 'Producto 2',
          catalogos_slug: 'no-existe',
        },
      ]);
      const result = await service.importEntityFile('products', asMulter(buf));
      expect(result.summary.succeeded).toBe(0);
      expect(result.summary.failed).toBe(1);
      expect(products.create).not.toHaveBeenCalled();
    });
  });

  describe('batch recovery (CA-T3)', () => {
    it('middle row failure does not abort others', async () => {
      categories.findIdBySlug
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null);
      categories.create
        .mockResolvedValueOnce({})
        .mockRejectedValueOnce(
          new BusinessException(
            ErrorCodes.VALIDATION_ERROR,
            'boom',
            HttpStatus.UNPROCESSABLE_ENTITY,
          ),
        )
        .mockResolvedValueOnce({});

      const buf = await buildLegacyWorkbook({
        Categories: [
          { Command: 'NEW', Slug: 'ok-1', Name: 'One' },
          { Command: 'NEW', Slug: 'bad', Name: 'Bad' },
          { Command: 'NEW', Slug: 'ok-2', Name: 'Two' },
        ],
      });
      const result = await service.importFile(asMulter(buf));
      expect(result.summary.succeeded).toBe(2);
      expect(result.summary.failed).toBe(1);
      expect(result.rows[1].status).toBe('error');
      expect(categories.create).toHaveBeenCalledTimes(3);
    });
  });

  describe('MERGE product without children (CA-T5)', () => {
    it('update does not pass presentations/colors arrays', async () => {
      products.findIdBySlug.mockResolvedValue(55);
      products.update.mockResolvedValue({});

      const buf = await buildLegacyWorkbook({
        Products: [
          {
            Command: 'MERGE',
            Slug: 'prod',
            Title: 'Updated',
            ForbiddenColumn: 'should-ignore',
          },
        ],
      });
      await service.importFile(asMulter(buf));
      expect(products.update).toHaveBeenCalledWith(
        55,
        expect.objectContaining({ title: 'Updated', slug: 'prod' }),
      );
      const dto = products.update.mock.calls[0][1];
      expect(dto.presentations).toBeUndefined();
      expect(dto.colors).toBeUndefined();
      expect(dto.finishes).toBeUndefined();
      expect(dto.sections).toBeUndefined();
      expect(dto.images).toBeUndefined();
    });
  });

  describe('product children bulk (FRENTE 3 / ronda 2)', () => {
    const allChildrenRow = {
      comando: 'NEW',
      slug: 'prod-hijos',
      titulo: 'Con hijos',
      catalogos_slug: 'catalogo-uno',
      presentaciones: '1 L,4 L',
      acabados: 'Mate;Satinado',
      colores: 'Blanco|#FFFFFF;Negro|#000000',
      secciones: 'Usos|#ff4b3c|<p>Usos</p>',
      imagenes: 'https://cdn/a.jpg,https://cdn/b.jpg',
    };

    it('NEW with all children passes arrays to create', async () => {
      catalogs.findIdBySlug.mockResolvedValue(10);
      products.findIdBySlug.mockResolvedValue(null);
      products.create.mockResolvedValue({});

      const buf = await buildEntityWorkbook('products', [allChildrenRow]);
      const result = await service.importEntityFile('products', asMulter(buf));
      expect(result.summary.succeeded).toBe(1);
      expect(products.create).toHaveBeenCalledWith(
        expect.objectContaining({
          presentations: [
            { value: '1 L', displayOrder: 0 },
            { value: '4 L', displayOrder: 1 },
          ],
          finishes: [
            { name: 'Mate', displayOrder: 0 },
            { name: 'Satinado', displayOrder: 1 },
          ],
          colors: [
            { name: 'Blanco', hexCode: '#FFFFFF', displayOrder: 0 },
            { name: 'Negro', hexCode: '#000000', displayOrder: 1 },
          ],
          sections: [
            {
              title: 'Usos',
              titleColor: '#ff4b3c',
              content: '<p>Usos</p>',
              displayOrder: 0,
            },
          ],
          images: [
            expect.objectContaining({
              url: 'https://cdn/a.jpg',
              publicId: 'a.jpg',
              isMain: true,
              displayOrder: 0,
            }),
            expect.objectContaining({
              url: 'https://cdn/b.jpg',
              publicId: 'b.jpg',
              isMain: false,
              displayOrder: 1,
            }),
          ],
          mainImageUrl: 'https://cdn/a.jpg',
        }),
      );
    });

    it('imagenes first URL becomes mainImageUrl', async () => {
      catalogs.findIdBySlug.mockResolvedValue(10);
      products.findIdBySlug.mockResolvedValue(null);
      products.create.mockResolvedValue({});

      const buf = await buildEntityWorkbook('products', [
        {
          comando: 'NEW',
          slug: 'con-img',
          titulo: 'Con imagen',
          catalogos_slug: 'catalogo-uno',
          imagenes: 'https://cdn/principal.jpg,https://cdn/extra.jpg',
        },
      ]);
      await service.importEntityFile('products', asMulter(buf));
      expect(products.create).toHaveBeenCalledWith(
        expect.objectContaining({
          mainImageUrl: 'https://cdn/principal.jpg',
          images: [
            expect.objectContaining({ url: 'https://cdn/principal.jpg', isMain: true }),
            expect.objectContaining({ url: 'https://cdn/extra.jpg', isMain: false }),
          ],
        }),
      );
    });

    it('legacy imagen_principal_url header maps to imagenes', async () => {
      catalogs.findIdBySlug.mockResolvedValue(10);
      products.findIdBySlug.mockResolvedValue(5);
      products.update.mockResolvedValue({});

      const wb = new ExcelJS.Workbook();
      wb.addWorksheet(LEEME_SHEET_NAME);
      const ws = wb.addWorksheet(DATA_SHEET_NAMES_ES.products);
      ws.addRow(['comando', 'slug', 'titulo', 'catalogos_slug', 'imagen_principal_url']);
      ws.addRow([
        'MERGE',
        'legacy-img',
        'Legacy',
        'catalogo-uno',
        'https://cdn/legacy.jpg',
      ]);
      const buf = Buffer.from(await wb.xlsx.writeBuffer());
      await service.importEntityFile('products', asMulter(buf));
      expect(products.update).toHaveBeenCalledWith(
        5,
        expect.objectContaining({
          mainImageUrl: 'https://cdn/legacy.jpg',
          images: [
            expect.objectContaining({ url: 'https://cdn/legacy.jpg', isMain: true }),
          ],
        }),
      );
    });

    it('MERGE product activo FALSE persists isActive', async () => {
      products.findIdBySlug.mockResolvedValue(12);
      products.update.mockResolvedValue({});

      const buf = await buildEntityWorkbook('products', [
        {
          comando: 'MERGE',
          slug: 'prod-off',
          titulo: 'Apagado',
          catalogos_slug: 'catalogo-uno',
          activo: 'FALSE',
        },
      ]);
      const result = await service.importEntityFile('products', asMulter(buf));
      expect(result.summary.succeeded).toBe(1);
      expect(products.update).toHaveBeenCalledWith(
        12,
        expect.objectContaining({ isActive: false }),
      );
    });

    it('import rejects invalid activo with VALIDATION_ERROR', async () => {
      products.findIdBySlug.mockResolvedValue(12);
      catalogs.findIdBySlug.mockResolvedValue(10);

      const buf = await buildEntityWorkbook('products', [
        {
          comando: 'MERGE',
          slug: 'bad-active',
          titulo: 'X',
          catalogos_slug: 'catalogo-uno',
          activo: 'quizas',
        },
      ]);
      const result = await service.importEntityFile('products', asMulter(buf));
      expect(result.summary.failed).toBe(1);
      expect(result.rows[0].code).toBe(ErrorCodes.VALIDATION_ERROR);
      expect(result.rows[0].message).toContain('activo');
    });

    it('NEW without imagen_principal_url assigns pool image', async () => {
      catalogs.findIdBySlug.mockResolvedValue(10);
      products.findIdBySlug.mockResolvedValue(null);
      products.create.mockResolvedValue({});

      const buf = await buildEntityWorkbook('products', [
        {
          comando: 'NEW',
          slug: 'sin-img',
          titulo: 'Sin imagen',
          catalogos_slug: 'catalogo-uno',
        },
      ]);
      await service.importEntityFile('products', asMulter(buf));
      expect(products.create).toHaveBeenCalledWith(
        expect.objectContaining({
          mainImageUrl: '/img/img-auxiliar.jpg',
        }),
      );
    });

    it('accepts legacy encodings and maps seccion icon', async () => {
      catalogs.findIdBySlug.mockResolvedValue(10);
      products.findIdBySlug.mockResolvedValue(null);
      products.create.mockResolvedValue({});

      const buf = await buildEntityWorkbook('products', [
        {
          comando: 'NEW',
          slug: 'legacy',
          titulo: 'Legacy',
          catalogos_slug: 'catalogo-uno',
          acabados: 'Mate|https://cdn/mate.jpg;Satinado',
          colores: 'Rojo|#FF0000|https://cdn/rojo.jpg',
          secciones: 'Usos|/img/icon.png|#ff4b3c|<p>Usos</p>',
        },
      ]);
      await service.importEntityFile('products', asMulter(buf));
      expect(products.create).toHaveBeenCalledWith(
        expect.objectContaining({
          finishes: [
            { name: 'Mate', displayOrder: 0 },
            { name: 'Satinado', displayOrder: 1 },
          ],
          colors: [{ name: 'Rojo', hexCode: '#FF0000', displayOrder: 0 }],
          sections: [
            {
              title: 'Usos',
              icon: '/img/icon.png',
              titleColor: '#ff4b3c',
              content: '<p>Usos</p>',
              displayOrder: 0,
            },
          ],
        }),
      );
    });

    it('maps seccion number to product icon pool', async () => {
      catalogs.findIdBySlug.mockResolvedValue(10);
      products.findIdBySlug.mockResolvedValue(null);
      products.create.mockResolvedValue({});

      const buf = await buildEntityWorkbook('products', [
        {
          comando: 'NEW',
          slug: 'icons',
          titulo: 'Con íconos',
          catalogos_slug: 'catalogo-uno',
          secciones:
            'Usos|5|#ff4b3c|<p>Usos</p>;Descripción|1|<p>Descripción</p>',
        },
      ]);
      await service.importEntityFile('products', asMulter(buf));
      expect(products.create).toHaveBeenCalledWith(
        expect.objectContaining({
          sections: [
            {
              title: 'Usos',
              icon: '/img/productos/icono-usos-100px.png',
              titleColor: '#ff4b3c',
              content: '<p>Usos</p>',
              displayOrder: 0,
            },
            {
              title: 'Descripción',
              icon: '/img/productos/icono-descripcion-100px.png',
              content: '<p>Descripción</p>',
              displayOrder: 1,
            },
          ],
        }),
      );
    });

    it('maps imagenes numbers to product icon pool', async () => {
      catalogs.findIdBySlug.mockResolvedValue(10);
      products.findIdBySlug.mockResolvedValue(null);
      products.create.mockResolvedValue({});

      const buf = await buildEntityWorkbook('products', [
        {
          comando: 'NEW',
          slug: 'imgs',
          titulo: 'Con imágenes numéricas',
          catalogos_slug: 'catalogo-uno',
          imagenes: '1,5',
        },
      ]);
      await service.importEntityFile('products', asMulter(buf));
      expect(products.create).toHaveBeenCalledWith(
        expect.objectContaining({
          images: [
            expect.objectContaining({
              url: '/img/productos/icono-descripcion-100px.png',
              isMain: true,
              displayOrder: 0,
            }),
            expect.objectContaining({
              url: '/img/productos/icono-usos-100px.png',
              isMain: false,
              displayOrder: 1,
            }),
          ],
        }),
      );
    });

    it('MERGE with presentaciones only passes presentations in payload', async () => {
      products.findIdBySlug.mockResolvedValue(77);
      products.update.mockResolvedValue({});

      const buf = await buildEntityWorkbook('products', [
        {
          comando: 'MERGE',
          slug: 'prod',
          titulo: 'Solo pres',
          presentaciones: '1 L,20 L',
        },
      ]);
      await service.importEntityFile('products', asMulter(buf));
      const dto = products.update.mock.calls[0][1];
      expect(dto.presentations).toEqual([
        { value: '1 L', displayOrder: 0 },
        { value: '20 L', displayOrder: 1 },
      ]);
      expect(dto.colors).toBeUndefined();
      expect(dto.finishes).toBeUndefined();
      expect(dto.sections).toBeUndefined();
      expect(dto.images).toBeUndefined();
    });

    it('invalid colores encoding returns BULK_PARSE_CHILDREN row error', async () => {
      products.findIdBySlug.mockResolvedValue(1);
      catalogs.findIdBySlug.mockResolvedValue(10);

      const buf = await buildEntityWorkbook('products', [
        {
          comando: 'MERGE',
          slug: 'bad-colors',
          titulo: 'X',
          catalogos_slug: 'catalogo-uno',
          colores: 'Rojo|not-a-hex',
        },
      ]);
      const result = await service.importEntityFile('products', asMulter(buf));
      expect(result.summary.failed).toBe(1);
      expect(result.rows[0].code).toBe(ErrorCodes.BULK_PARSE_CHILDREN);
      expect(products.update).not.toHaveBeenCalled();
    });

    it('template and export include new child columns', async () => {
      const templateBuf = await service.buildTemplate('products');
      const templateWb = new ExcelJS.Workbook();
      await templateWb.xlsx.load(templateBuf as unknown as ExcelJS.Buffer);
      const templateSheet = templateWb.getWorksheet(DATA_SHEET_NAMES_ES.products)!;
      const templateHeaders: string[] = [];
      templateSheet.getRow(1).eachCell((c) => templateHeaders.push(String(c.value)));
      expect(templateHeaders).toEqual(
        expect.arrayContaining([
          'presentaciones',
          'acabados',
          'colores',
          'secciones',
          'imagenes',
        ]),
      );
      expect(templateSheet.getRow(2).getCell(8).value).toBe('1 L,4 L,20 L');
      expect(templateSheet.getRow(2).getCell(9).value).toBe('Mate;Satinado');

      products.findAllAdmin.mockResolvedValue({
        data: [
          {
            id: 1,
            catalogId: 10,
            catalogs: [{ id: 10, slug: 'cat', name: 'C', categoryId: 1, categoryName: 'X' }],
            title: 'Prod',
            slug: 'prod',
            description: null,
            mainImageUrl: null,
            technicalSheetUrl: null,
            isActive: true,
            displayOrder: 0,
            presentations: [{ id: 1, value: '1 L', displayOrder: 0 }],
            finishes: [{ id: 1, name: 'Mate', imageUrl: null, displayOrder: 0 }],
            colors: [{ id: 1, name: 'Blanco', hexCode: '#FFFFFF', imageUrl: null, displayOrder: 0 }],
            sections: [
              {
                id: 1,
                title: 'Usos',
                icon: '/icon.png',
                titleColor: '#ff4b3c',
                content: '<p>x</p>',
                displayOrder: 0,
              },
            ],
            images: [
              { id: 1, url: 'https://cdn/a.jpg', publicId: 'a', isMain: true, displayOrder: 0 },
            ],
          },
        ],
        meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
      });

      const exportBuf = await service.buildExport('products');
      const exportWb = new ExcelJS.Workbook();
      await exportWb.xlsx.load(exportBuf as unknown as ExcelJS.Buffer);
      const exportSheet = exportWb.getWorksheet(DATA_SHEET_NAMES_ES.products)!;
      expect(exportSheet.getRow(2).getCell(8).value).toBe('1 L');
      expect(exportSheet.getRow(2).getCell(9).value).toBe('Mate');
      expect(exportSheet.getRow(2).getCell(10).value).toBe('Blanco|#FFFFFF');
      expect(exportSheet.getRow(2).getCell(11).value).toBe(
        'Usos|/icon.png|#ff4b3c|<p>x</p>',
      );
      expect(exportSheet.getRow(2).getCell(12).value).toBe('https://cdn/a.jpg');
    });
  });

  describe('DELETE flag (CA-E1 / Paso 3)', () => {
    it('DELETE disabled → BULK_COMMAND_DISABLED and no remove', async () => {
      bulkDeleteEnabled = false;
      const buf = await buildLegacyWorkbook({
        Categories: [{ Command: 'DELETE', Slug: 'gone' }],
      });
      const result = await service.importFile(asMulter(buf));
      expect(result.rows[0].code).toBe(ErrorCodes.BULK_COMMAND_DISABLED);
      expect(categories.remove).not.toHaveBeenCalled();
    });

    it('DELETE enabled removes in Products→Catalogs→Categories order (CA-T4)', async () => {
      bulkDeleteEnabled = true;
      const order: string[] = [];
      products.findIdBySlug.mockResolvedValue(1);
      catalogs.findIdBySlug.mockResolvedValue(2);
      categories.findIdBySlug.mockResolvedValue(3);
      products.remove.mockImplementation(async () => {
        order.push('product');
      });
      catalogs.remove.mockImplementation(async () => {
        order.push('catalog');
      });
      categories.remove.mockImplementation(async () => {
        order.push('category');
      });

      const buf = await buildLegacyWorkbook({
        Categories: [{ Command: 'DELETE', Slug: 'c' }],
        Catalogs: [{ Command: 'DELETE', Slug: 'k' }],
        Products: [{ Command: 'DELETE', Slug: 'p' }],
      });
      const result = await service.importFile(asMulter(buf));
      expect(result.summary.succeeded).toBe(3);
      expect(order).toEqual(['product', 'catalog', 'category']);
    });

    it('failed DELETE row does not abort remaining', async () => {
      bulkDeleteEnabled = true;
      products.findIdBySlug
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(2);
      products.remove.mockResolvedValue(undefined);

      const buf = await buildLegacyWorkbook({
        Products: [
          { Command: 'DELETE', Slug: 'missing' },
          { Command: 'DELETE', Slug: 'ok' },
        ],
      });
      const result = await service.importFile(asMulter(buf));
      expect(result.summary.failed).toBe(1);
      expect(result.summary.succeeded).toBe(1);
      expect(products.remove).toHaveBeenCalledTimes(1);
    });

    it('orphan DELETE: remove category is called (CA-E4)', async () => {
      bulkDeleteEnabled = true;
      categories.findIdBySlug.mockResolvedValue(9);
      categories.remove.mockResolvedValue(undefined);
      const buf = await buildLegacyWorkbook({
        Categories: [{ Command: 'DELETE', Slug: 'parent' }],
      });
      await service.importFile(asMulter(buf));
      expect(categories.remove).toHaveBeenCalledWith(9);
    });
  });

  describe('LEEME y descripciones (bulk-data-leeme-ux)', () => {
    it('LEEME sin em dash y con slugs de pinturas en plantilla', async () => {
      const buf = await service.buildTemplate('categories');
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(buf as unknown as ExcelJS.Buffer);
      const leeme = wb.getWorksheet(LEEME_SHEET_NAME)!;
      const lines: string[] = [];
      leeme.eachRow((row) => {
        const v = row.getCell(1).value;
        if (v != null) lines.push(String(v));
      });
      const allText = lines.join('\n');
      expect(allText).not.toContain('—');
      expect(allText).toContain('pinturas-interiores');
      expect(allText).toContain('PASO 1 DE 3');

      const sheet = wb.getWorksheet(DATA_SHEET_NAMES_ES.categories)!;
      expect(sheet.getRow(2).getCell(2).value).toBe('pinturas-interiores');
      expect(String(sheet.getRow(2).getCell(4).value)).toContain('<strong>');
    });

    it('import preserves HTML in category description', async () => {
      categories.findIdBySlug.mockResolvedValue(null);
      categories.create.mockResolvedValue({});
      const html = '<p>Linea <strong>lavable</strong></p>';
      const buf = await buildEntityWorkbook('categories', [
        { comando: 'NEW', slug: 'cat', nombre: 'Cat', descripcion: html },
      ]);
      await service.importEntityFile('categories', asMulter(buf));
      expect(categories.create).toHaveBeenCalledWith(
        expect.objectContaining({ description: html }),
      );
    });

    it('MERGE catalog imagen_url sets imageUrl', async () => {
      categories.findIdBySlug.mockResolvedValue(1);
      catalogs.findIdBySlug.mockResolvedValue(10);
      catalogs.update.mockResolvedValue({});
      const buf = await buildEntityWorkbook('catalogs', [
        {
          comando: 'MERGE',
          slug: 'latex',
          nombre: 'Latex',
          categorias_slug: 'pinturas',
          imagen_url: 'https://cdn.example/catalog.jpg',
        },
      ]);
      await service.importEntityFile('catalogs', asMulter(buf));
      expect(catalogs.update).toHaveBeenCalledWith(
        10,
        expect.objectContaining({
          imageUrl: 'https://cdn.example/catalog.jpg',
        }),
      );
    });

    it('import rich text cell converts to HTML', async () => {
      categories.findIdBySlug.mockResolvedValue(null);
      categories.create.mockResolvedValue({});
      const wb = new ExcelJS.Workbook();
      wb.addWorksheet(LEEME_SHEET_NAME);
      const ws = wb.addWorksheet(DATA_SHEET_NAMES_ES.categories);
      ws.addRow([...HEADERS_BY_ENTITY.categories]);
      const row = ws.addRow(['NEW', 'rt-cat', 'C', '', '', '', '']);
      row.getCell(4).value = {
        richText: [
          { text: 'Pintura ', font: {} },
          { text: 'lavable', font: { bold: true } },
        ],
      };
      const buf = Buffer.from(await wb.xlsx.writeBuffer());
      await service.importEntityFile('categories', asMulter(buf));
      expect(categories.create).toHaveBeenCalledWith(
        expect.objectContaining({
          description: expect.stringContaining('<strong>lavable</strong>'),
        }),
      );
    });

    it('rejects corrupt xlsx with BULK_FILE_INVALID', async () => {
      await expect(
        service.importEntityFile(
          'categories',
          asMulter(Buffer.from('not-a-valid-xlsx')),
        ),
      ).rejects.toMatchObject({ code: ErrorCodes.BULK_FILE_INVALID });
    });

    it('rejects missing required headers with BULK_HEADERS_INVALID', async () => {
      const wb = new ExcelJS.Workbook();
      wb.addWorksheet(LEEME_SHEET_NAME);
      const ws = wb.addWorksheet(DATA_SHEET_NAMES_ES.categories);
      ws.addRow(['nombre', 'descripcion']);
      const buf = Buffer.from(await wb.xlsx.writeBuffer());
      await expect(
        service.importEntityFile('categories', asMulter(buf)),
      ).rejects.toMatchObject({ code: ErrorCodes.BULK_HEADERS_INVALID });
    });

    it('buildExport(catalogs) filters by categoryId', async () => {
      catalogs.findAllPublic.mockImplementation(
        async (page, limit, categoryId) => ({
          data:
            categoryId === 5
              ? [
                  {
                    id: 1,
                    name: 'Latex',
                    slug: 'latex',
                    category: { id: 5, name: 'Pinturas', slug: 'pinturas' },
                    description: null,
                    imageUrl: null,
                    pdfUrl: null,
                    pdfButtonLabel: 'PDF',
                    extraCategories: [],
                  },
                ]
              : [
                  {
                    id: 1,
                    name: 'Latex',
                    slug: 'latex',
                    category: { id: 5, name: 'Pinturas', slug: 'pinturas' },
                    description: null,
                    imageUrl: null,
                    pdfUrl: null,
                    pdfButtonLabel: 'PDF',
                    extraCategories: [],
                  },
                  {
                    id: 2,
                    name: 'Otro',
                    slug: 'otro',
                    category: { id: 9, name: 'X', slug: 'x' },
                    description: null,
                    imageUrl: null,
                    pdfUrl: null,
                    pdfButtonLabel: 'PDF',
                    extraCategories: [],
                  },
                ],
          meta: { page: 1, limit: 100, total: categoryId === 5 ? 1 : 2, totalPages: 1 },
        }),
      );

      const buf = await service.buildExport('catalogs', { categoryId: 5 });
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(buf as unknown as ExcelJS.Buffer);
      const sheet = wb.getWorksheet(DATA_SHEET_NAMES_ES.catalogs)!;
      expect(sheet.rowCount).toBe(2);
      expect(catalogs.findAllPublic).toHaveBeenCalledWith(1, 100, 5);
    });

    it('maps DB unique violation to SLUG_TAKEN row error (concurrency)', async () => {
      categories.findIdBySlug.mockResolvedValue(null);
      categories.create.mockRejectedValue(
        new QueryFailedError(
          'INSERT INTO categories',
          [],
          { code: '23505', constraint: 'categories_slug_key' },
        ),
      );

      const buf = await buildEntityWorkbook('categories', [
        { comando: 'NEW', slug: 'race-cat', nombre: 'Race' },
      ]);
      const result = await service.importEntityFile('categories', asMulter(buf));
      expect(result.summary.failed).toBe(1);
      expect(result.rows[0].code).toBe(ErrorCodes.SLUG_TAKEN);
    });
  });
});
