import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';
import * as ExcelJS from 'exceljs';
import { CategoriesService } from '../categories/categories.service';
import { CatalogsService } from '../catalogs/catalogs.service';
import { ProductsService } from '../products/products.service';
import type {
  ColorInputDto,
  FinishInputDto,
  ImageInputDto,
  PresentationInputDto,
  SectionInputDto,
} from '../products/dto/create-product.dto';
import type { ProductResponseDto } from '../products/dto/product-response.dto';
import { BusinessException } from '../common/errors/business.exception';
import { ErrorCodes } from '../common/errors/error-codes';
import type { EnvConfig } from '../config/env.validation';
import {
  BulkCommand,
  normalizeBulkCommand,
} from './bulk-command';
import {
  ALLOWED_CANONICAL_BY_ENTITY,
  ALLOWED_CANONICAL_BY_SHEET,
  BATCH_SIZE,
  BulkEntity,
  DATA_SHEET_NAMES_ES,
  ENTITY_TO_SHEET,
  EXAMPLE_ROWS,
  HEADERS_BY_ENTITY,
  HEADERS_BY_SHEET,
  HEADER_ALIASES,
  LEEME_CONTENT,
  LEEME_SHEET_NAME,
  MAX_FILE_BYTES,
  MAX_ROWS,
  SHEET_NAMES,
  SheetName,
  XLSX_EXTENSION,
  XLSX_MIME,
} from './bulk-sheet.constants';
import { randomProductImage } from './product-image-pool';
import type {
  ImportResult,
  ImportRowResult,
} from './dto/import-result.dto';

type CellMap = Record<string, string>;

interface ParsedRow {
  sheet: SheetName;
  row: number;
  cells: CellMap;
}

const ALLOWED_MIMES = new Set([
  XLSX_MIME,
  'application/vnd.ms-excel',
  'application/octet-stream',
]);

@Injectable()
export class BulkDataService {
  constructor(
    private readonly categories: CategoriesService,
    private readonly catalogs: CatalogsService,
    private readonly products: ProductsService,
    private readonly config: ConfigService<EnvConfig, true>,
  ) {}

  get bulkDeleteEnabled(): boolean {
    return this.config.get('BULK_DELETE_ENABLED', { infer: true }) ?? false;
  }

  /** Legacy: 3 hojas EN sin LEEME (compat) */
  async buildTemplate(entity?: BulkEntity): Promise<Buffer> {
    if (entity == null) {
      const workbook = new ExcelJS.Workbook();
      for (const name of SHEET_NAMES) {
        const sheet = workbook.addWorksheet(name);
        sheet.addRow([...HEADERS_BY_SHEET[name]]);
      }
      return Buffer.from(await workbook.xlsx.writeBuffer());
    }
    const workbook = new ExcelJS.Workbook();
    this.addLeemeSheet(workbook, entity);
    const dataSheet = workbook.addWorksheet(DATA_SHEET_NAMES_ES[entity]);
    dataSheet.addRow([...HEADERS_BY_ENTITY[entity]]);
    dataSheet.addRow([...EXAMPLE_ROWS[entity]]);
    return Buffer.from(await workbook.xlsx.writeBuffer());
  }

  /** Legacy: export multi-hoja EN; v2: una entidad con LEEME + hoja ES */
  async buildExport(entity?: BulkEntity): Promise<Buffer> {
    if (entity == null) {
      const workbook = new ExcelJS.Workbook();
      await this.writeCategoriesExportLegacy(workbook);
      await this.writeCatalogsExportLegacy(workbook);
      await this.writeProductsExportLegacy(workbook);
      return Buffer.from(await workbook.xlsx.writeBuffer());
    }
    const workbook = new ExcelJS.Workbook();
    this.addLeemeSheet(workbook, entity);
    if (entity === 'categories') {
      await this.writeCategoriesExportEntity(workbook);
    } else if (entity === 'catalogs') {
      await this.writeCatalogsExportEntity(workbook);
    } else {
      await this.writeProductsExportEntity(workbook);
    }
    return Buffer.from(await workbook.xlsx.writeBuffer());
  }

  /** Legacy: import 3 hojas */
  async importFile(file: Express.Multer.File): Promise<ImportResult> {
    this.assertFileValid(file);
    const parsed = await this.parseLegacyWorkbook(file.buffer);
    return this.processParsedRows(parsed);
  }

  /** v2: import una entidad */
  async importEntityFile(
    entity: BulkEntity,
    file: Express.Multer.File,
  ): Promise<ImportResult> {
    this.assertFileValid(file);
    const parsed = await this.parseEntityWorkbook(file.buffer, entity);
    return this.processParsedRows(parsed);
  }

  private async processParsedRows(parsed: ParsedRow[]): Promise<ImportResult> {
    if (parsed.length > MAX_ROWS) {
      throw new BusinessException(
        ErrorCodes.BULK_ROW_LIMIT_EXCEEDED,
        `El archivo supera el límite de ${MAX_ROWS} filas`,
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const rows: ImportRowResult[] = [];
    const nonDelete = parsed.filter((r) => {
      const cmd = normalizeBulkCommand(r.cells['comando']);
      return cmd !== 'DELETE';
    });
    const deletes = parsed.filter((r) => {
      const cmd = normalizeBulkCommand(r.cells['comando']);
      return cmd === 'DELETE';
    });

    const sheetsInFile = [...new Set(parsed.map((r) => r.sheet))];
    const processOrder = SHEET_NAMES.filter((s) => sheetsInFile.includes(s));

    for (const sheet of processOrder) {
      const sheetRows = nonDelete.filter((r) => r.sheet === sheet);
      await this.processBatches(sheetRows, rows, false);
    }

    if (!this.bulkDeleteEnabled) {
      for (const r of deletes) {
        rows.push({
          sheet: r.sheet,
          row: r.row,
          slug: cellOrNull(r.cells['slug']),
          command: 'DELETE',
          status: 'error',
          code: ErrorCodes.BULK_COMMAND_DISABLED,
          message: 'DELETE no está habilitado',
        });
      }
    } else {
      const deleteOrder: SheetName[] = ['Products', 'Catalogs', 'Categories'];
      for (const sheet of deleteOrder) {
        if (!sheetsInFile.includes(sheet)) continue;
        const sheetRows = deletes.filter((r) => r.sheet === sheet);
        await this.processBatches(sheetRows, rows, true);
      }
    }

    return this.aggregate(rows);
  }

  private addLeemeSheet(
    workbook: ExcelJS.Workbook,
    entity: BulkEntity,
  ): void {
    const sheet = workbook.addWorksheet(LEEME_SHEET_NAME);
    for (const line of LEEME_CONTENT[entity]) {
      sheet.addRow([line]);
    }
  }

  private async processBatches(
    items: ParsedRow[],
    out: ImportRowResult[],
    isDeletePhase: boolean,
  ): Promise<void> {
    for (let i = 0; i < items.length; i += BATCH_SIZE) {
      const chunk = items.slice(i, i + BATCH_SIZE);
      for (const item of chunk) {
        const result = await this.processRow(item, isDeletePhase);
        out.push(result);
      }
    }
  }

  private async processRow(
    item: ParsedRow,
    isDeletePhase: boolean,
  ): Promise<ImportRowResult> {
    const command = normalizeBulkCommand(item.cells['comando']);
    if (!command) {
      return rowError(
        item,
        'MERGE',
        ErrorCodes.BULK_INVALID_COMMAND,
        'Comando inválido',
      );
    }

    if (command === 'IGNORE') {
      return {
        sheet: item.sheet,
        row: item.row,
        slug: cellOrNull(item.cells['slug']),
        command,
        status: 'skipped',
      };
    }

    if (command === 'DELETE') {
      if (!isDeletePhase || !this.bulkDeleteEnabled) {
        return rowError(
          item,
          command,
          ErrorCodes.BULK_COMMAND_DISABLED,
          'DELETE no está habilitado',
        );
      }
      return this.executeDelete(item);
    }

    try {
      if (item.sheet === 'Categories') {
        await this.processCategory(item, command);
      } else if (item.sheet === 'Catalogs') {
        await this.processCatalog(item, command);
      } else {
        await this.processProduct(item, command);
      }
      return {
        sheet: item.sheet,
        row: item.row,
        slug: cellOrNull(item.cells['slug']),
        command,
        status: 'success',
      };
    } catch (err) {
      return this.captureRowError(item, command, err);
    }
  }

  private async processCategory(
    item: ParsedRow,
    command: BulkCommand,
  ): Promise<void> {
    const slug = requireSlug(item);
    const existingId = await this.categories.findIdBySlug(slug);
    const name = cellOrNull(item.cells['nombre']);
    const payload = {
      slug,
      name: name ?? undefined,
      description: optionalCell(item.cells['descripcion']),
      description2: optionalCell(item.cells['descripcion_2']),
      coverImageUrl: optionalCell(item.cells['imagen_portada_url']),
      cardImageUrl: optionalCell(item.cells['imagen_tarjeta_url']),
    };

    if (command === 'NEW') {
      if (existingId != null) {
        throw new BusinessException(
          ErrorCodes.SLUG_TAKEN,
          'El slug ya está en uso',
          HttpStatus.CONFLICT,
        );
      }
      if (!name) {
        throw new BusinessException(
          ErrorCodes.VALIDATION_ERROR,
          'nombre es requerido para NEW',
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
      }
      await this.categories.create({ ...payload, name });
      return;
    }

    if (command === 'UPDATE') {
      if (existingId == null) {
        throw new BusinessException(
          ErrorCodes.CATEGORY_NOT_FOUND,
          'Categoría no encontrada',
          HttpStatus.NOT_FOUND,
        );
      }
      await this.categories.update(existingId, payload);
      return;
    }

    if (existingId == null) {
      if (!name) {
        throw new BusinessException(
          ErrorCodes.VALIDATION_ERROR,
          'nombre es requerido para crear',
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
      }
      await this.categories.create({ ...payload, name });
    } else {
      await this.categories.update(existingId, payload);
    }
  }

  private async processCatalog(
    item: ParsedRow,
    command: BulkCommand,
  ): Promise<void> {
    const slug = requireSlug(item);
    const existingId = await this.catalogs.findIdBySlug(slug);
    const name = cellOrNull(item.cells['nombre']);
    const categorySlug = cellOrNull(item.cells['categoria_slug']);

    let categoryId: number | undefined;
    if (categorySlug) {
      const id = await this.categories.findIdBySlug(categorySlug);
      if (id == null) {
        throw new BusinessException(
          ErrorCodes.CATEGORY_NOT_FOUND,
          `Categoría padre "${categorySlug}" no existe`,
          HttpStatus.NOT_FOUND,
        );
      }
      categoryId = id;
    }

    let extraCategoryIds: number[] | undefined;
    const extrasRaw = cellOrNull(item.cells['categorias_extra_slugs']);
    if (extrasRaw != null) {
      extraCategoryIds = await this.resolveExtraCategoryIds(
        extrasRaw,
        categoryId,
      );
    }

    const payload = {
      slug,
      name: name ?? undefined,
      categoryId,
      description: optionalCell(item.cells['descripcion']),
      imageUrl: optionalCell(item.cells['imagen_url']),
      pdfUrl: optionalCell(item.cells['pdf_url']),
      pdfButtonLabel: optionalCell(item.cells['pdf_boton']),
      extraCategoryIds,
    };

    if (command === 'NEW') {
      if (existingId != null) {
        throw new BusinessException(
          ErrorCodes.SLUG_TAKEN,
          'El slug ya está en uso',
          HttpStatus.CONFLICT,
        );
      }
      if (!name || categoryId == null) {
        throw new BusinessException(
          ErrorCodes.VALIDATION_ERROR,
          'nombre y categoria_slug son requeridos para NEW',
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
      }
      await this.catalogs.create({
        ...payload,
        name,
        categoryId,
      });
      return;
    }

    if (command === 'UPDATE') {
      if (existingId == null) {
        throw new BusinessException(
          ErrorCodes.CATALOG_NOT_FOUND,
          'Catálogo no encontrado',
          HttpStatus.NOT_FOUND,
        );
      }
      await this.catalogs.update(existingId, payload);
      return;
    }

    if (existingId == null) {
      if (!name || categoryId == null) {
        throw new BusinessException(
          ErrorCodes.VALIDATION_ERROR,
          'nombre y categoria_slug son requeridos para crear',
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
      }
      await this.catalogs.create({
        ...payload,
        name,
        categoryId,
      });
    } else {
      await this.catalogs.update(existingId, payload);
    }
  }

  private async processProduct(
    item: ParsedRow,
    command: BulkCommand,
  ): Promise<void> {
    const slug = requireSlug(item);
    const existingId = await this.products.findIdBySlug(slug);
    const title = cellOrNull(item.cells['titulo']);
    const catalogSlugsRaw = cellOrNull(item.cells['catalogo_slugs']);

    let catalogIds: number[] | undefined;
    if (catalogSlugsRaw) {
      catalogIds = await this.resolveCatalogIds(catalogSlugsRaw);
    }

    const isActive = parseBool(item.cells['activo']);
    const displayOrder = parseNonNegInt(item.cells['orden']);
    const rawMainImage = optionalCell(item.cells['imagen_principal_url']);
    const willCreate =
      command === 'NEW' || (command === 'MERGE' && existingId == null);
    const mainImageUrl =
      rawMainImage ?? (willCreate ? randomProductImage() : undefined);

    const payload = {
      slug,
      title: title ?? undefined,
      catalogIds,
      description: optionalCell(item.cells['descripcion']),
      mainImageUrl,
      technicalSheetUrl: optionalCell(item.cells['ficha_tecnica_url']),
      isActive: isActive ?? undefined,
      displayOrder: displayOrder ?? undefined,
      ...this.parseProductChildren(item),
    };

    if (command === 'NEW') {
      if (existingId != null) {
        throw new BusinessException(
          ErrorCodes.SLUG_TAKEN,
          'El slug ya está en uso',
          HttpStatus.CONFLICT,
        );
      }
      if (!title || !catalogIds?.length) {
        throw new BusinessException(
          ErrorCodes.VALIDATION_ERROR,
          'titulo y catalogo_slugs son requeridos para NEW',
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
      }
      await this.products.create({
        ...payload,
        title,
        catalogIds,
      });
      return;
    }

    if (command === 'UPDATE') {
      if (existingId == null) {
        throw new BusinessException(
          ErrorCodes.PRODUCT_NOT_FOUND,
          'Producto no encontrado',
          HttpStatus.NOT_FOUND,
        );
      }
      await this.products.update(existingId, payload);
      return;
    }

    if (existingId == null) {
      if (!title || !catalogIds?.length) {
        throw new BusinessException(
          ErrorCodes.VALIDATION_ERROR,
          'titulo y catalogo_slugs son requeridos para crear',
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
      }
      await this.products.create({
        ...payload,
        title,
        catalogIds,
      });
    } else {
      await this.products.update(existingId, payload);
    }
  }

  private parseProductChildren(item: ParsedRow): {
    presentations?: PresentationInputDto[];
    finishes?: FinishInputDto[];
    colors?: ColorInputDto[];
    sections?: SectionInputDto[];
    images?: ImageInputDto[];
  } {
    const result: {
      presentations?: PresentationInputDto[];
      finishes?: FinishInputDto[];
      colors?: ColorInputDto[];
      sections?: SectionInputDto[];
      images?: ImageInputDto[];
    } = {};

    if (item.cells['presentaciones'] !== undefined) {
      result.presentations = parsePresentationsCell(item.cells['presentaciones']);
    }
    if (item.cells['acabados'] !== undefined) {
      result.finishes = parseFinishesCell(item.cells['acabados']);
    }
    if (item.cells['colores'] !== undefined) {
      result.colors = parseColorsCell(item.cells['colores']);
    }
    if (item.cells['secciones'] !== undefined) {
      result.sections = parseSectionsCell(item.cells['secciones']);
    }
    if (item.cells['imagenes_urls'] !== undefined) {
      result.images = parseImagesCell(item.cells['imagenes_urls']);
    }

    return result;
  }

  private async resolveCatalogIds(raw: string): Promise<number[]> {
    const slugs = raw
      .split(/[,;]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const ids: number[] = [];
    for (const s of slugs) {
      const id = await this.catalogs.findIdBySlug(s);
      if (id == null) {
        throw new BusinessException(
          ErrorCodes.CATALOG_NOT_FOUND,
          `Catálogo "${s}" no existe`,
          HttpStatus.NOT_FOUND,
        );
      }
      if (!ids.includes(id)) ids.push(id);
    }
    return ids;
  }

  private async executeDelete(item: ParsedRow): Promise<ImportRowResult> {
    const command: BulkCommand = 'DELETE';
    try {
      const slug = requireSlug(item);
      if (item.sheet === 'Categories') {
        const id = await this.categories.findIdBySlug(slug);
        if (id == null) {
          throw new BusinessException(
            ErrorCodes.CATEGORY_NOT_FOUND,
            'Categoría no encontrada',
            HttpStatus.NOT_FOUND,
          );
        }
        await this.categories.remove(id);
      } else if (item.sheet === 'Catalogs') {
        const id = await this.catalogs.findIdBySlug(slug);
        if (id == null) {
          throw new BusinessException(
            ErrorCodes.CATALOG_NOT_FOUND,
            'Catálogo no encontrado',
            HttpStatus.NOT_FOUND,
          );
        }
        await this.catalogs.remove(id);
      } else {
        const id = await this.products.findIdBySlug(slug);
        if (id == null) {
          throw new BusinessException(
            ErrorCodes.PRODUCT_NOT_FOUND,
            'Producto no encontrado',
            HttpStatus.NOT_FOUND,
          );
        }
        await this.products.remove(id);
      }
      return {
        sheet: item.sheet,
        row: item.row,
        slug,
        command,
        status: 'success',
      };
    } catch (err) {
      return this.captureRowError(item, command, err);
    }
  }

  private async resolveExtraCategoryIds(
    raw: string,
    primaryId?: number,
  ): Promise<number[]> {
    const slugs = raw
      .split(/[,;]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const ids: number[] = [];
    for (const s of slugs) {
      const id = await this.categories.findIdBySlug(s);
      if (id == null) {
        throw new BusinessException(
          ErrorCodes.CATEGORY_NOT_FOUND,
          `Categoría adicional "${s}" no existe`,
          HttpStatus.NOT_FOUND,
        );
      }
      if (primaryId != null && id === primaryId) continue;
      if (!ids.includes(id)) ids.push(id);
    }
    return ids;
  }

  private assertFileValid(file: Express.Multer.File): void {
    if (!file?.buffer?.length) {
      throw new BusinessException(
        ErrorCodes.BULK_FILE_INVALID,
        'Archivo vacío o ausente',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    if (file.size > MAX_FILE_BYTES || file.buffer.length > MAX_FILE_BYTES) {
      throw new BusinessException(
        ErrorCodes.BULK_FILE_TOO_LARGE,
        'El archivo supera 10 MB',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    const name = (file.originalname ?? '').toLowerCase();
    const mime = (file.mimetype ?? '').toLowerCase();
    const extOk = name.endsWith(XLSX_EXTENSION);
    const mimeOk = !mime || ALLOWED_MIMES.has(mime);
    if (!extOk || !mimeOk) {
      throw new BusinessException(
        ErrorCodes.BULK_FILE_INVALID,
        'Solo se aceptan archivos .xlsx',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
  }

  private async parseLegacyWorkbook(buffer: Buffer): Promise<ParsedRow[]> {
    const workbook = await this.loadWorkbook(buffer);

    for (const name of SHEET_NAMES) {
      if (!workbook.getWorksheet(name)) {
        throw new BusinessException(
          ErrorCodes.BULK_FILE_INVALID,
          `Falta la hoja requerida: ${name}`,
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
      }
    }

    const rows: ParsedRow[] = [];
    for (const sheetName of SHEET_NAMES) {
      const sheet = workbook.getWorksheet(sheetName)!;
      rows.push(
        ...this.extractSheetRows(sheet, sheetName, ALLOWED_CANONICAL_BY_SHEET[sheetName]),
      );
    }
    return rows;
  }

  private async parseEntityWorkbook(
    buffer: Buffer,
    entity: BulkEntity,
  ): Promise<ParsedRow[]> {
    const workbook = await this.loadWorkbook(buffer);
    const sheet = this.findEntityDataSheet(workbook, entity);
    if (!sheet) {
      throw new BusinessException(
        ErrorCodes.BULK_FILE_INVALID,
        `Falta la hoja de datos (${DATA_SHEET_NAMES_ES[entity]} o ${ENTITY_TO_SHEET[entity]})`,
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    const sheetName = ENTITY_TO_SHEET[entity];
    return this.extractSheetRows(
      sheet,
      sheetName,
      ALLOWED_CANONICAL_BY_ENTITY[entity],
    );
  }

  private findEntityDataSheet(
    workbook: ExcelJS.Workbook,
    entity: BulkEntity,
  ): ExcelJS.Worksheet | undefined {
    const candidates = [
      DATA_SHEET_NAMES_ES[entity],
      ENTITY_TO_SHEET[entity],
    ];
    for (const name of candidates) {
      const sheet = workbook.getWorksheet(name);
      if (sheet) return sheet;
    }
    return undefined;
  }

  private async loadWorkbook(buffer: Buffer): Promise<ExcelJS.Workbook> {
    const workbook = new ExcelJS.Workbook();
    try {
      await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer);
    } catch {
      throw new BusinessException(
        ErrorCodes.BULK_FILE_INVALID,
        'No se pudo leer el workbook XLSX',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    return workbook;
  }

  private extractSheetRows(
    sheet: ExcelJS.Worksheet,
    sheetName: SheetName,
    allowed: Set<string>,
  ): ParsedRow[] {
    const headerRow = sheet.getRow(1);
    const headerIndex = new Map<number, string>();
    headerRow.eachCell({ includeEmpty: false }, (cell, col) => {
      const raw = String(cell.value ?? '').trim();
      const canonical = resolveHeader(raw);
      if (canonical && allowed.has(canonical)) {
        headerIndex.set(col, canonical);
      }
    });

    const rows: ParsedRow[] = [];
    sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
      if (rowNumber === 1) return;
      const cells: CellMap = {};
      let hasContent = false;
      for (const [col, header] of headerIndex) {
        const raw = cellToString(row.getCell(col).value);
        if (raw !== '') {
          cells[header] = raw;
          hasContent = true;
        }
      }
      if (!hasContent) return;
      rows.push({ sheet: sheetName, row: rowNumber, cells });
    });
    return rows;
  }

  private async writeCategoriesExportLegacy(
    workbook: ExcelJS.Workbook,
  ): Promise<void> {
    const sheet = workbook.addWorksheet('Categories');
    sheet.addRow([...HEADERS_BY_SHEET.Categories]);
    await this.fillCategoriesRows(sheet, [...HEADERS_BY_SHEET.Categories], false);
  }

  private async writeCatalogsExportLegacy(
    workbook: ExcelJS.Workbook,
  ): Promise<void> {
    const sheet = workbook.addWorksheet('Catalogs');
    sheet.addRow([...HEADERS_BY_SHEET.Catalogs]);
    await this.fillCatalogsRows(sheet, [...HEADERS_BY_SHEET.Catalogs], false);
  }

  private async writeProductsExportLegacy(
    workbook: ExcelJS.Workbook,
  ): Promise<void> {
    const sheet = workbook.addWorksheet('Products');
    sheet.addRow([...HEADERS_BY_SHEET.Products]);
    await this.fillProductsRows(sheet, [...HEADERS_BY_SHEET.Products], false);
  }

  private async writeCategoriesExportEntity(
    workbook: ExcelJS.Workbook,
  ): Promise<void> {
    const sheet = workbook.addWorksheet(DATA_SHEET_NAMES_ES.categories);
    sheet.addRow([...HEADERS_BY_ENTITY.categories]);
    await this.fillCategoriesRows(sheet, [...HEADERS_BY_ENTITY.categories], true);
  }

  private async writeCatalogsExportEntity(
    workbook: ExcelJS.Workbook,
  ): Promise<void> {
    const sheet = workbook.addWorksheet(DATA_SHEET_NAMES_ES.catalogs);
    sheet.addRow([...HEADERS_BY_ENTITY.catalogs]);
    await this.fillCatalogsRows(sheet, [...HEADERS_BY_ENTITY.catalogs], true);
  }

  private async writeProductsExportEntity(
    workbook: ExcelJS.Workbook,
  ): Promise<void> {
    const sheet = workbook.addWorksheet(DATA_SHEET_NAMES_ES.products);
    sheet.addRow([...HEADERS_BY_ENTITY.products]);
    await this.fillProductsRows(sheet, [...HEADERS_BY_ENTITY.products], true);
  }

  private async fillCategoriesRows(
    sheet: ExcelJS.Worksheet,
    headers: string[],
    spanish: boolean,
  ): Promise<void> {
    let page = 1;
    const limit = 100;
    for (;;) {
      const { data, meta } = await this.categories.findAllPublic(page, limit);
      for (const c of data) {
        const row = spanish
          ? [
              'MERGE',
              c.slug,
              c.name,
              c.description ?? '',
              c.description2 ?? '',
              c.coverImageUrl ?? '',
              c.cardImageUrl ?? '',
            ]
          : [
              'MERGE',
              c.slug,
              c.name,
              c.description ?? '',
              c.description2 ?? '',
              c.coverImageUrl ?? '',
              c.cardImageUrl ?? '',
            ];
        sheet.addRow(row);
      }
      if (page >= meta.totalPages) break;
      page += 1;
    }
    void headers;
  }

  private async fillCatalogsRows(
    sheet: ExcelJS.Worksheet,
    _headers: string[],
    spanish: boolean,
  ): Promise<void> {
    let page = 1;
    const limit = 100;
    for (;;) {
      const { data, meta } = await this.catalogs.findAllPublic(page, limit);
      for (const c of data) {
        const categorySlug = c.category?.slug ?? '';
        const extras = (c.extraCategories ?? []).map((e) => e.slug).join(',');
        if (spanish) {
          sheet.addRow([
            'MERGE',
            c.slug,
            c.name,
            categorySlug,
            extras,
            c.description ?? '',
            c.imageUrl ?? '',
            c.pdfUrl ?? '',
            c.pdfButtonLabel ?? '',
          ]);
        } else {
          sheet.addRow([
            'MERGE',
            c.slug,
            c.name,
            categorySlug,
            c.description ?? '',
            c.imageUrl ?? '',
            c.pdfUrl ?? '',
            c.pdfButtonLabel ?? '',
            extras,
          ]);
        }
      }
      if (page >= meta.totalPages) break;
      page += 1;
    }
  }

  private async fillProductsRows(
    sheet: ExcelJS.Worksheet,
    headers: string[],
    spanish: boolean,
  ): Promise<void> {
    let page = 1;
    const limit = 100;
    for (;;) {
      const { data, meta } = await this.products.findAllAdmin(page, limit);
      for (const p of data) {
        const catalogSlugs = this.formatProductCatalogSlugs(p);
        const childColumns = this.formatProductChildrenColumns(p);
        if (spanish) {
          sheet.addRow([
            'MERGE',
            p.slug,
            p.title,
            catalogSlugs,
            p.description ?? '',
            p.mainImageUrl ?? '',
            p.technicalSheetUrl ?? '',
            p.isActive ? 'TRUE' : 'FALSE',
            p.displayOrder,
            ...childColumns,
          ]);
        } else {
          const primarySlug =
            p.catalogs.find((c) => c.id === p.catalogId)?.slug ??
            p.catalogs[0]?.slug ??
            '';
          sheet.addRow([
            'MERGE',
            p.slug,
            p.title,
            primarySlug,
            p.description ?? '',
            p.mainImageUrl ?? '',
            p.technicalSheetUrl ?? '',
            p.isActive ? 'TRUE' : 'FALSE',
            p.displayOrder,
            ...childColumns,
          ]);
        }
      }
      if (page >= meta.totalPages) break;
      page += 1;
    }
    void headers;
  }

  private formatProductCatalogSlugs(p: {
    catalogId: number;
    catalogs: Array<{ id: number; slug?: string }>;
  }): string {
    const primary =
      p.catalogs.find((c) => c.id === p.catalogId) ?? p.catalogs[0];
    const rest = p.catalogs.filter((c) => c.id !== primary?.id);
    const ordered = primary ? [primary, ...rest] : rest;
    return ordered.map((c) => c.slug ?? '').filter(Boolean).join(',');
  }

  private formatProductChildrenColumns(p: ProductResponseDto): string[] {
    const presentations = [...(p.presentations ?? [])]
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((item) => item.value)
      .join(',');

    const finishes = [...(p.finishes ?? [])]
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((item) => item.name)
      .join(';');

    const colors = [...(p.colors ?? [])]
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((item) =>
        item.hexCode ? `${item.name}|${item.hexCode}` : item.name,
      )
      .join(';');

    const sections = [...(p.sections ?? [])]
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((item) => {
        const parts = [item.title];
        if (item.titleColor) parts.push(item.titleColor);
        parts.push(item.content ?? '');
        return parts.join('|');
      })
      .join(';');

    const imagesSorted = [...(p.images ?? [])].sort(
      (a, b) => a.displayOrder - b.displayOrder,
    );
    const mainImage =
      imagesSorted.find((item) => item.isMain) ?? imagesSorted[0];
    const otherImages = imagesSorted.filter((item) => item !== mainImage);
    const images = [...(mainImage ? [mainImage] : []), ...otherImages]
      .map((item) => item.url)
      .join(',');

    return [presentations, finishes, colors, sections, images];
  }

  private captureRowError(
    item: ParsedRow,
    command: BulkCommand,
    err: unknown,
  ): ImportRowResult {
    if (err instanceof BusinessException) {
      return rowError(item, command, err.code, err.detail);
    }
    return rowError(
      item,
      command,
      ErrorCodes.INTERNAL_ERROR,
      'Error inesperado en la fila',
    );
  }

  private aggregate(rows: ImportRowResult[]): ImportResult {
    let succeeded = 0;
    let failed = 0;
    let skipped = 0;
    for (const r of rows) {
      if (r.status === 'success') succeeded += 1;
      else if (r.status === 'error') failed += 1;
      else skipped += 1;
    }
    return {
      summary: {
        total: rows.length,
        succeeded,
        failed,
        skipped,
      },
      rows,
    };
  }
}

function resolveHeader(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (HEADER_ALIASES[trimmed]) return HEADER_ALIASES[trimmed];
  const key = Object.keys(HEADER_ALIASES).find(
    (k) => k.toLowerCase() === trimmed.toLowerCase(),
  );
  return key ? HEADER_ALIASES[key] : null;
}

function cellOrNull(v: string | undefined): string | null {
  if (v == null) return null;
  const t = v.trim();
  return t === '' ? null : t;
}

function optionalCell(v: string | undefined): string | undefined {
  const n = cellOrNull(v);
  return n === null ? undefined : n;
}

function requireSlug(item: ParsedRow): string {
  const slug = cellOrNull(item.cells['slug']);
  if (!slug) {
    throw new BusinessException(
      ErrorCodes.BULK_SLUG_REQUIRED,
      'slug es requerido',
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
  return slug;
}

function rowError(
  item: ParsedRow,
  command: BulkCommand,
  code: string,
  message: string,
): ImportRowResult {
  return {
    sheet: item.sheet,
    row: item.row,
    slug: cellOrNull(item.cells['slug']),
    command,
    status: 'error',
    code,
    message,
  };
}

function cellToString(value: ExcelJS.CellValue): string {
  if (value == null) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object' && 'text' in value && typeof value.text === 'string') {
    return value.text;
  }
  if (typeof value === 'object' && 'result' in value) {
    return cellToString(value.result as ExcelJS.CellValue);
  }
  if (typeof value === 'object' && 'richText' in value && Array.isArray(value.richText)) {
    return value.richText.map((r: { text?: string }) => r.text ?? '').join('');
  }
  return String(value);
}

function parseBool(raw: string | undefined): boolean | undefined {
  const v = cellOrNull(raw);
  if (v == null) return undefined;
  const u = v.toUpperCase();
  if (u === 'TRUE' || u === '1' || u === 'YES' || u === 'SI' || u === 'SÍ') {
    return true;
  }
  if (u === 'FALSE' || u === '0' || u === 'NO') return false;
  return undefined;
}

function parseNonNegInt(raw: string | undefined): number | undefined {
  const v = cellOrNull(raw);
  if (v == null) return undefined;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) return undefined;
  return n;
}

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

function bulkParseChildrenError(detail: string): never {
  throw new BusinessException(
    ErrorCodes.BULK_PARSE_CHILDREN,
    detail,
    HttpStatus.UNPROCESSABLE_ENTITY,
  );
}

function isLikelyUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function inferPublicIdFromUrl(url: string): string {
  try {
    const segments = new URL(url).pathname.split('/').filter(Boolean);
    const last = segments[segments.length - 1];
    if (last && last.length <= 255) return last;
  } catch {
    /* fall through */
  }
  return createHash('sha256').update(url).digest('hex').slice(0, 16);
}

function parsePresentationsCell(raw: string): PresentationInputDto[] {
  const values = raw
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  if (values.length === 0) {
    bulkParseChildrenError('presentaciones: al menos un valor requerido');
  }
  return values.map((value, index) => ({ value, displayOrder: index }));
}

function parseFinishesCell(raw: string): FinishInputDto[] {
  const items = raw
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean);
  if (items.length === 0) {
    bulkParseChildrenError('acabados: al menos un valor requerido');
  }
  return items.map((item, index) => {
    // Formato: nombre (ignoramos |url legacy)
    const name = item.split('|')[0]?.trim();
    if (!name) {
      bulkParseChildrenError('acabados: nombre requerido en cada ítem');
    }
    return {
      name,
      displayOrder: index,
    };
  });
}

function parseColorsCell(raw: string): ColorInputDto[] {
  const items = raw
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean);
  if (items.length === 0) {
    bulkParseChildrenError('colores: al menos un valor requerido');
  }
  return items.map((item, index) => {
    // Formato: nombre|#hex (ignoramos 3er campo url legacy)
    const parts = item.split('|');
    const name = parts[0]?.trim();
    if (!name) {
      bulkParseChildrenError('colores: nombre requerido en cada ítem');
    }
    const hexRaw = parts[1]?.trim();
    let hexCode: string | undefined;
    if (hexRaw) {
      if (!HEX_COLOR_RE.test(hexRaw)) {
        bulkParseChildrenError(`colores: hex inválido "${hexRaw}"`);
      }
      hexCode = hexRaw;
    }
    return {
      name,
      hexCode,
      displayOrder: index,
    };
  });
}

function parseSectionsCell(raw: string): SectionInputDto[] {
  const items = raw
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean);
  if (items.length === 0) {
    bulkParseChildrenError('secciones: al menos un valor requerido');
  }
  return items.map((item, index) => {
    const parts = item.split('|');
    const title = parts[0]?.trim();
    if (!title) {
      bulkParseChildrenError('secciones: título requerido en cada ítem');
    }

    // Nuevo: titulo|color_hex|html  ó  titulo|html
    // Legacy: titulo|icono|color|html (icono se ignora)
    if (parts.length >= 2 && HEX_COLOR_RE.test((parts[1] ?? '').trim())) {
      return {
        title,
        titleColor: parts[1].trim(),
        content: parts.slice(2).join('|'),
        displayOrder: index,
      };
    }

    if (parts.length >= 3 && HEX_COLOR_RE.test((parts[2] ?? '').trim())) {
      return {
        title,
        titleColor: parts[2].trim(),
        content: parts.slice(3).join('|'),
        displayOrder: index,
      };
    }

    return {
      title,
      content: parts.slice(1).join('|'),
      displayOrder: index,
    };
  });
}

function parseImagesCell(raw: string): ImageInputDto[] {
  const urls = raw
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  if (urls.length === 0) {
    bulkParseChildrenError('imagenes_urls: al menos una URL requerida');
  }
  return urls.map((url, index) => {
    if (!isLikelyUrl(url)) {
      bulkParseChildrenError(`imagenes_urls: URL inválida "${url}"`);
    }
    return {
      url,
      publicId: inferPublicIdFromUrl(url),
      isMain: index === 0,
      displayOrder: index,
    };
  });
}
