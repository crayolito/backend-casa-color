import {
  Controller,
  Get,
  Header,
  HttpStatus,
  Param,
  ParseEnumPipe,
  Post,
  Query,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOkResponse,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BusinessException } from '../common/errors/business.exception';
import { ErrorCodes } from '../common/errors/error-codes';
import { BulkDataService } from './bulk-data.service';
import {
  BULK_ENTITIES,
  BulkEntity,
  EXPORT_FILENAMES,
  MAX_FILE_BYTES,
  TEMPLATE_FILENAMES,
  XLSX_MIME,
} from './bulk-sheet.constants';
import {
  BulkExportQueryDto,
  parseBulkExportFilters,
} from './dto/bulk-export-query.dto';

@ApiTags('bulk-data')
@Controller('admin/bulk-data')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class BulkDataController {
  constructor(private readonly bulkData: BulkDataService) {}

  @Get('template')
  @Header('Content-Type', XLSX_MIME)
  @Header(
    'Content-Disposition',
    'attachment; filename="casa-color-bulk-template.xlsx"',
  )
  @ApiOkResponse({ description: 'Template XLSX legacy (3 hojas EN)' })
  async templateLegacy(): Promise<StreamableFile> {
    const buffer = await this.bulkData.buildTemplate();
    return new StreamableFile(buffer);
  }

  @Get('template/:entity')
  @Header('Content-Type', XLSX_MIME)
  @ApiParam({ name: 'entity', enum: BULK_ENTITIES })
  @ApiOkResponse({ description: 'Plantilla XLSX por entidad (LEEME + ES)' })
  async templateEntity(
    @Param('entity', new ParseEnumPipe(BULK_ENTITIES)) entity: BulkEntity,
  ): Promise<StreamableFile> {
    const buffer = await this.bulkData.buildTemplate(entity);
    return new StreamableFile(buffer, {
      type: XLSX_MIME,
      disposition: `attachment; filename="${TEMPLATE_FILENAMES[entity]}"`,
    });
  }

  @Get('export')
  @Header('Content-Type', XLSX_MIME)
  @Header(
    'Content-Disposition',
    'attachment; filename="casa-color-catalog-export.xlsx"',
  )
  @ApiOkResponse({ description: 'Export XLSX legacy (3 hojas EN)' })
  async exportLegacy(): Promise<StreamableFile> {
    const buffer = await this.bulkData.buildExport();
    return new StreamableFile(buffer);
  }

  @Get('export/:entity')
  @Header('Content-Type', XLSX_MIME)
  @ApiParam({ name: 'entity', enum: BULK_ENTITIES })
  @ApiOkResponse({ description: 'Export XLSX por entidad (LEEME + ES)' })
  async exportEntity(
    @Param('entity', new ParseEnumPipe(BULK_ENTITIES)) entity: BulkEntity,
    @Query() query: BulkExportQueryDto,
  ): Promise<StreamableFile> {
    const filters = parseBulkExportFilters(query);
    const buffer = await this.bulkData.buildExport(entity, filters);
    return new StreamableFile(buffer, {
      type: XLSX_MIME,
      disposition: `attachment; filename="${EXPORT_FILENAMES[entity]}"`,
    });
  }

  @Post('import')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
      required: ['file'],
    },
  })
  @ApiOkResponse({ description: 'Import legacy (3 hojas)' })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_FILE_BYTES },
    }),
  )
  async importLegacy(
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<{ data: Awaited<ReturnType<BulkDataService['importFile']>> }> {
    if (!file) {
      throw new BusinessException(
        ErrorCodes.BULK_FILE_INVALID,
        'Campo file requerido',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    const data = await this.bulkData.importFile(file);
    return { data };
  }

  @Post('import/:entity')
  @ApiConsumes('multipart/form-data')
  @ApiParam({ name: 'entity', enum: BULK_ENTITIES })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
      required: ['file'],
    },
  })
  @ApiOkResponse({ description: 'Import por entidad (1 hoja)' })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_FILE_BYTES },
    }),
  )
  async importEntity(
    @Param('entity', new ParseEnumPipe(BULK_ENTITIES)) entity: BulkEntity,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<{ data: Awaited<ReturnType<BulkDataService['importFile']>> }> {
    if (!file) {
      throw new BusinessException(
        ErrorCodes.BULK_FILE_INVALID,
        'Campo file requerido',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    const data = await this.bulkData.importEntityFile(entity, file);
    return { data };
  }
}
