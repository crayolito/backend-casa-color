import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';
import * as ExcelJS from 'exceljs';
import * as cheerio from 'cheerio';
import { QueryFailedError } from 'typeorm';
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
import { splitSlugs } from '../common/utils/ordered-relations';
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
  PRODUCT_ICON_IMAGES,
  productIconByNumber,
  productIconNumber,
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
import type { BulkExportFilters } from './dto/bulk-export-query.dto';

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
  async buildExport(
    entity?: BulkEntity,
    filters?: BulkExportFilters,
  ): Promise<Buffer> {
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
      await this.writeCategoriesExportEntity(workbook, filters);
    } else if (entity === 'catalogs') {
      await this.writeCatalogsExportEntity(workbook, filters);
    } else {
      await this.writeProductsExportEntity(workbook, filters);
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
      description: optionalDescriptionCell(item.cells['descripcion']),
      description2: optionalDescriptionCell(item.cells['descripcion_2']),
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

    let categoryId: number | null | undefined;
    let extraCategoryIds: number[] | undefined;
    if (item.cells['categorias_slug'] !== undefined) {
      const categoriesRaw = cellOrNull(item.cells['categorias_slug']);
      if (categoriesRaw) {
        const ids = await this.resolveCategoryIdsBySlug(categoriesRaw);
        categoryId = ids[0] ?? null;
        extraCategoryIds = ids.slice(1);
      } else {
        categoryId = null;
        extraCategoryIds = [];
      }
    }

    const payload = {
      slug,
      name: name ?? undefined,
      categoryId,
      description: optionalDescriptionCell(item.cells['descripcion']),
      imageUrl:
        optionalCell(item.cells['imagen_url']) ??
        optionalCell(item.cells['imagen_tarjeta_url']),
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
      if (!name) {
        throw new BusinessException(
          ErrorCodes.VALIDATION_ERROR,
          'nombre es requerido para NEW',
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
      }
      await this.catalogs.create({
        ...payload,
        name,
        categoryId: categoryId ?? null,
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
      if (!name) {
        throw new BusinessException(
          ErrorCodes.VALIDATION_ERROR,
          'nombre es requerido para crear',
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
      }
      await this.catalogs.create({
        ...payload,
        name,
        categoryId: categoryId ?? null,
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
    const catalogSlugsRaw = cellOrNull(item.cells['catalogos_slug']);

    let catalogIds: number[] | undefined;
    if (catalogSlugsRaw) {
      catalogIds = await this.resolveCatalogIdsBySlug(catalogSlugsRaw);
    }

    const isActive = resolveActiveCell(item);
    const willCreate =
      command === 'NEW' || (command === 'MERGE' && existingId == null);
    const childData = this.parseProductChildren(item);
    if (childData.images?.length) {
      childData.images = childData.images.map((img, index) => ({
        ...img,
        isMain: index === 0,
        displayOrder: index,
      }));
    }
    const mainImageUrl =
      childData.images?.[0]?.url ??
      (willCreate ? randomProductImage() : undefined);

    const payload = {
      slug,
      title: title ?? undefined,
      catalogIds,
      description: optionalDescriptionCell(item.cells['descripcion']),
      mainImageUrl,
      technicalSheetUrl: optionalCell(item.cells['ficha_tecnica_url']),
      isActive,
      ...childData,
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
          'titulo y catálogos son requeridos para NEW',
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
          'titulo y catálogos son requeridos para crear',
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
    if (item.cells['imagenes'] !== undefined) {
      result.images = parseImagesCell(item.cells['imagenes']);
    }

    return result;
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

  private async resolveCategoryIdsBySlug(raw: string): Promise<number[]> {
    const slugs = splitSlugs(raw);
    const ids: number[] = [];
    for (const slug of slugs) {
      const id = await this.categories.findIdBySlug(slug);
      if (id == null) {
        throw new BusinessException(
          ErrorCodes.CATEGORY_NOT_FOUND,
          `Categoría "${slug}" no existe`,
          HttpStatus.NOT_FOUND,
        );
      }
      if (!ids.includes(id)) ids.push(id);
    }
    return ids;
  }

  private async resolveCatalogIdsBySlug(raw: string): Promise<number[]> {
    const slugs = splitSlugs(raw);
    const ids: number[] = [];
    for (const slug of slugs) {
      const id = await this.catalogs.findIdBySlug(slug);
      if (id == null) {
        throw new BusinessException(
          ErrorCodes.CATALOG_NOT_FOUND,
          `Catálogo "${slug}" no existe`,
          HttpStatus.NOT_FOUND,
        );
      }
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
        'No pudimos leer el archivo Excel. Verificá que sea un .xlsx válido y que no esté dañado.',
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

    this.assertRequiredHeaders(headerIndex);

    const rows: ParsedRow[] = [];
    sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
      if (rowNumber === 1) return;
      const cells: CellMap = {};
      let hasContent = false;
      for (const [col, header] of headerIndex) {
        const rawValue = row.getCell(col).value;
        if (header === 'activo') {
          const rawStr = cellToString(rawValue).trim();
          if (rawStr !== '') {
            cells[header] = rawStr;
            hasContent = true;
          }
          continue;
        }
        const raw =
          header === 'descripcion' || header === 'descripcion_2'
            ? cellValueToDescription(rawValue)
            : cellToString(rawValue);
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

  private assertRequiredHeaders(headerIndex: Map<number, string>): void {
    const present = new Set(headerIndex.values());
    const missing: string[] = [];
    if (!present.has('comando')) missing.push('comando');
    if (!present.has('slug')) missing.push('slug');
    if (missing.length > 0) {
      throw new BusinessException(
        ErrorCodes.BULK_HEADERS_INVALID,
        `Faltan columnas obligatorias en la hoja: ${missing.join(', ')}`,
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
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
    filters?: BulkExportFilters,
  ): Promise<void> {
    const sheet = workbook.addWorksheet(DATA_SHEET_NAMES_ES.categories);
    sheet.addRow([...HEADERS_BY_ENTITY.categories]);
    await this.fillCategoriesRows(
      sheet,
      [...HEADERS_BY_ENTITY.categories],
      true,
      filters,
    );
  }

  private async writeCatalogsExportEntity(
    workbook: ExcelJS.Workbook,
    filters?: BulkExportFilters,
  ): Promise<void> {
    const sheet = workbook.addWorksheet(DATA_SHEET_NAMES_ES.catalogs);
    sheet.addRow([...HEADERS_BY_ENTITY.catalogs]);
    await this.fillCatalogsRows(
      sheet,
      [...HEADERS_BY_ENTITY.catalogs],
      true,
      filters,
    );
  }

  private async writeProductsExportEntity(
    workbook: ExcelJS.Workbook,
    filters?: BulkExportFilters,
  ): Promise<void> {
    const sheet = workbook.addWorksheet(DATA_SHEET_NAMES_ES.products);
    sheet.addRow([...HEADERS_BY_ENTITY.products]);
    await this.fillProductsRows(
      sheet,
      [...HEADERS_BY_ENTITY.products],
      true,
      filters,
    );
  }

  private matchesSlugFilter(slug: string, filters?: BulkExportFilters): boolean {
    if (!filters?.slugs?.length) return true;
    return filters.slugs.includes(slug);
  }

  private async fillCategoriesRows(
    sheet: ExcelJS.Worksheet,
    headers: string[],
    spanish: boolean,
    filters?: BulkExportFilters,
  ): Promise<void> {
    let page = 1;
    const limit = 100;
    for (;;) {
      const { data, meta } = await this.categories.findAllPublic(page, limit);
      for (const c of data) {
        if (!this.matchesSlugFilter(c.slug, filters)) continue;
        const row = spanish
          ? [
              'MERGE',
              c.slug,
              c.name,
              htmlToRichText(c.description),
              htmlToRichText(c.description2),
              c.coverImageUrl ?? '',
              c.cardImageUrl ?? '',
            ]
          : [
              'MERGE',
              c.slug,
              c.name,
              htmlToRichText(c.description),
              htmlToRichText(c.description2),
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
    filters?: BulkExportFilters,
  ): Promise<void> {
    let page = 1;
    const limit = 100;
    for (;;) {
      const { data, meta } = await this.catalogs.findAllPublic(
        page,
        limit,
        filters?.categoryId,
      );
      for (const c of data) {
        if (!this.matchesSlugFilter(c.slug, filters)) continue;
        const categorySlugs = [
          c.category?.slug,
          ...(c.extraCategories ?? []).map((e) => e.slug),
        ]
          .filter(Boolean)
          .join(',');
        if (spanish) {
          sheet.addRow([
            'MERGE',
            c.slug,
            c.name,
            categorySlugs,
            htmlToRichText(c.description),
            c.imageUrl ?? '',
            c.pdfUrl ?? '',
            c.pdfButtonLabel ?? '',
          ]);
        } else {
          sheet.addRow([
            'MERGE',
            c.slug,
            c.name,
            categorySlugs,
            htmlToRichText(c.description),
            c.imageUrl ?? '',
            c.pdfUrl ?? '',
            c.pdfButtonLabel ?? '',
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
    filters?: BulkExportFilters,
  ): Promise<void> {
    let page = 1;
    const limit = 100;
    for (;;) {
      const { data, meta } = await this.products.findAllAdmin(
        page,
        limit,
        filters?.catalogId,
        filters?.categoryId,
      );
      for (const p of data) {
        if (!this.matchesSlugFilter(p.slug, filters)) continue;
        const catalogSlugs = this.formatProductCatalogSlugs(p);
        const childColumns = this.formatProductChildrenColumns(p);
        if (spanish) {
          sheet.addRow([
            'MERGE',
            p.slug,
            p.title,
            catalogSlugs,
            htmlToRichText(p.description),
            p.technicalSheetUrl ?? '',
            p.isActive ? 'TRUE' : 'FALSE',
            ...childColumns,
          ]);
        } else {
          sheet.addRow([
            'MERGE',
            p.slug,
            p.title,
            catalogSlugs,
            htmlToRichText(p.description),
            p.technicalSheetUrl ?? '',
            p.isActive ? 'TRUE' : 'FALSE',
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
    catalogId: number | null;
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
        if (item.icon) {
          const num = productIconNumber(item.icon);
          parts.push(num > 0 ? String(num) : item.icon);
        }
        if (item.titleColor) parts.push(item.titleColor);
        parts.push(item.content ?? '');
        return parts.join('|');
      })
      .join(';');

    const imagesSorted = [...(p.images ?? [])].sort(
      (a, b) => a.displayOrder - b.displayOrder,
    );
    const imageUrls: string[] = [];
    const mainUrl = p.mainImageUrl?.trim();
    if (mainUrl) {
      imageUrls.push(mainUrl);
    }
    for (const item of imagesSorted) {
      const url = item.url?.trim();
      if (url && !imageUrls.includes(url)) {
        imageUrls.push(url);
      }
    }
    const images = imageUrls.join(',');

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
    if (isUniqueConstraintViolation(err)) {
      return rowError(
        item,
        command,
        ErrorCodes.SLUG_TAKEN,
        'El slug ya está en uso',
      );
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

function isUniqueConstraintViolation(err: unknown): boolean {
  if (!(err instanceof QueryFailedError)) return false;
  const driver = err.driverError as { code?: string } | undefined;
  return driver?.code === '23505';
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

function optionalDescriptionCell(v: string | undefined): string | undefined {
  return optionalCell(v);
}

const HTML_TAG_RE = /<[a-z][\s\S]*>/i;

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Convierte valor de celda Excel a descripción HTML/texto para persistir.
 * Acepta HTML literal, rich text de Excel o texto plano.
 */
function cellValueToDescription(value: ExcelJS.CellValue): string {
  if (value == null) return '';
  if (typeof value === 'object' && 'richText' in value && Array.isArray(value.richText)) {
    return richTextRunsToHtml(
      value.richText as Array<{ text?: string; font?: Partial<ExcelJS.Font> }>,
    );
  }
  const plain = cellToString(value).trim();
  if (!plain) return '';
  if (HTML_TAG_RE.test(plain)) return plain;
  return plain;
}

function richTextRunsToHtml(
  runs: Array<{ text?: string; font?: Partial<ExcelJS.Font> }>,
): string {
  const segments: string[] = [];
  for (const run of runs) {
    const text = run.text ?? '';
    if (!text) continue;
    const font = run.font ?? {};
    const escaped = escapeHtmlText(text);
    if (font.bold) segments.push(`<strong>${escaped}</strong>`);
    else if (font.italic) segments.push(`<em>${escaped}</em>`);
    else if (font.underline) segments.push(`<u>${escaped}</u>`);
    else segments.push(escaped);
  }
  const joined = segments.join('');
  if (!joined.includes('\n')) return joined;

  const lines = joined.split('\n').map((l) => l.trim()).filter(Boolean);
  const parts: string[] = [];
  let listItems: string[] = [];

  const flushList = (): void => {
    if (listItems.length > 0) {
      parts.push(`<ul>${listItems.map((i) => `<li>${i}</li>`).join('')}</ul>`);
      listItems = [];
    }
  };

  for (const line of lines) {
    if (line.startsWith('• ')) {
      listItems.push(line.slice(2));
    } else {
      flushList();
      parts.push(`<p>${line}</p>`);
    }
  }
  flushList();
  return parts.join('');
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

type RichRun = { text: string; font?: Partial<ExcelJS.Font> };

const FONT_KEY_SEP = '\u0001';

const BLOCK_TAGS = new Set([
  'p',
  'div',
  'ul',
  'ol',
  'blockquote',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
]);

interface HtmlNode {
  type: string;
  data?: string;
  tagName?: string;
  children?: HtmlNode[];
}

function fontKey(font?: Partial<ExcelJS.Font>): string {
  if (!font) return '';
  const color = font.color;
  return [
    font.bold ?? false,
    font.italic ?? false,
    font.underline ?? false,
    font.strike ?? false,
    font.size ?? 0,
    typeof color === 'string' ? color : color?.argb ?? '',
  ].join(FONT_KEY_SEP);
}

/**
 * Convierte HTML (TipTap) a rich text de ExcelJS para que el export
 * muestre negritas, cursivas, subrayados y encabezados en vez del
 * markup crudo. Texto plano sin tags se devuelve como string.
 */
function htmlToRichText(
  html: string | null | undefined,
): ExcelJS.CellRichTextValue | string {
  if (!html) return '';
  const clean = html.trim();
  if (!clean) return '';
  if (!/<[a-z][\s\S]*>/i.test(clean)) return clean;

  const $ = cheerio.load(clean);
  const runs: RichRun[] = [];

  const walk = (node: HtmlNode, font: Partial<ExcelJS.Font>): void => {
    if (node.type === 'text') {
      const text = (node.data ?? '').replace(/\s+/g, ' ');
      if (text) runs.push({ text, font });
      return;
    }
    if (node.type !== 'tag') return;
    const tag = node.tagName?.toLowerCase() ?? '';
    const next: Partial<ExcelJS.Font> = { ...font };
    const children = node.children ?? [];

    switch (tag) {
      case 'strong':
      case 'b':
        next.bold = true;
        break;
      case 'em':
      case 'i':
        next.italic = true;
        break;
      case 'u':
        next.underline = true;
        break;
      case 's':
      case 'strike':
        next.strike = true;
        break;
      case 'h1':
      case 'h2':
      case 'h3':
      case 'h4':
      case 'h5':
      case 'h6':
        next.bold = true;
        next.size = tag === 'h1' ? 16 : tag === 'h2' ? 14 : tag === 'h3' ? 13 : 12;
        children.forEach((child) => walk(child, next));
        runs.push({ text: '\n', font });
        return;
      case 'a':
        next.underline = true;
        next.color = { argb: 'FF2563EB' };
        break;
      case 'br':
        runs.push({ text: '\n', font });
        return;
      case 'li':
        runs.push({ text: '\u2022 ', font });
        children.forEach((child) => walk(child, next));
        runs.push({ text: '\n', font });
        return;
      case 'td':
      case 'th':
        children.forEach((child) => walk(child, next));
        runs.push({ text: '\t', font });
        return;
      default:
        children.forEach((child) => walk(child, next));
        if (BLOCK_TAGS.has(tag)) runs.push({ text: '\n', font });
        return;
    }
    children.forEach((child) => walk(child, next));
  };

  const rootChildren = $.root()[0].children as HtmlNode[];
  rootChildren.forEach((child) => walk(child, {}));

  if (runs.length === 0) return '';

  const merged: RichRun[] = [];
  for (const run of runs) {
    const prev = merged[merged.length - 1];
    if (prev && fontKey(prev.font) === fontKey(run.font)) {
      prev.text += run.text;
    } else {
      merged.push({ text: run.text, font: run.font });
    }
  }

  if (merged.length === 1 && !merged[0].font) {
    return merged[0].text;
  }
  return { richText: merged };
}

function parseBool(raw: string | undefined): boolean | undefined {
  const v = cellOrNull(raw);
  if (v == null) return undefined;
  const u = v
    .toUpperCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '');
  if (
    u === 'TRUE' ||
    u === '1' ||
    u === 'YES' ||
    u === 'SI' ||
    u === 'S' ||
    u === 'VERDADERO' ||
    u === 'V'
  ) {
    return true;
  }
  if (
    u === 'FALSE' ||
    u === '0' ||
    u === 'NO' ||
    u === 'N' ||
    u === 'FALSO' ||
    u === 'F'
  ) {
    return false;
  }
  return undefined;
}

function parseBoolCellValue(value: ExcelJS.CellValue): boolean | undefined {
  if (value === true) return true;
  if (value === false) return false;
  if (typeof value === 'number') {
    if (value === 1) return true;
    if (value === 0) return false;
    return undefined;
  }
  return parseBool(cellToString(value));
}

function resolveActiveCell(item: ParsedRow): boolean | undefined {
  if (item.cells['activo'] === undefined) return undefined;
  const parsed =
    parseBoolCellValue(item.cells['activo']) ??
    parseBool(item.cells['activo']);
  if (parsed === undefined) {
    throw new BusinessException(
      ErrorCodes.VALIDATION_ERROR,
      'activo: usá TRUE o FALSE (también SI/NO o VERDADERO/FALSO)',
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
  return parsed;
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

    const second = (parts[1] ?? '').trim();

    // Formato: titulo|numero_icono|color|html  (color opcional)
    if (/^\d{1,2}$/.test(second)) {
      const icon = productIconByNumber(Number(second));
      if (!icon) {
        bulkParseChildrenError(
          `secciones: número de ícono inválido "${second}" (disponibles 1-${PRODUCT_ICON_IMAGES.length})`,
        );
      }
      const third = (parts[2] ?? '').trim();
      if (third && HEX_COLOR_RE.test(third)) {
        return {
          title,
          icon,
          titleColor: third,
          content: parts.slice(3).join('|'),
          displayOrder: index,
        };
      }
      return {
        title,
        icon,
        content: parts.slice(2).join('|'),
        displayOrder: index,
      };
    }

    // Formato: titulo|icono_url|color|html  (ícono directo, no numerado)
    if (second && !HEX_COLOR_RE.test(second)) {
      const third = (parts[2] ?? '').trim();
      if (third && HEX_COLOR_RE.test(third)) {
        return {
          title,
          icon: second,
          titleColor: third,
          content: parts.slice(3).join('|'),
          displayOrder: index,
        };
      }
      return {
        title,
        icon: second,
        content: parts.slice(2).join('|'),
        displayOrder: index,
      };
    }

    // Formato: titulo|color|html  ó  titulo|html
    if (second && HEX_COLOR_RE.test(second)) {
      return {
        title,
        titleColor: second,
        content: parts.slice(2).join('|'),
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
  const entries = raw
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  if (entries.length === 0) {
    bulkParseChildrenError('imagenes: al menos una URL o número requerido');
  }
  return entries.map((entry, index) => {
    if (/^\d{1,2}$/.test(entry)) {
      const iconUrl = productIconByNumber(Number(entry));
      if (!iconUrl) {
        bulkParseChildrenError(
          `imagenes: número inválido "${entry}" (disponibles 1-${PRODUCT_ICON_IMAGES.length})`,
        );
      }
      return {
        url: iconUrl,
        publicId: `icono-${entry}`,
        isMain: index === 0,
        displayOrder: index,
      };
    }
    if (!isLikelyUrl(entry)) {
      bulkParseChildrenError(`imagenes: URL inválida "${entry}"`);
    }
    return {
      url: entry,
      publicId: inferPublicIdFromUrl(entry),
      isMain: index === 0,
      displayOrder: index,
    };
  });
}
