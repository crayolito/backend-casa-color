import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CatalogsService } from './catalogs.service';
import { CreateCatalogDto } from './dto/create-catalog.dto';
import { ListCatalogsQueryDto } from './dto/list-catalogs-query.dto';
import { UpdateCatalogDto } from './dto/update-catalog.dto';

@ApiTags('catalogs')
@Controller()
export class CatalogsController {
  constructor(private readonly catalogsService: CatalogsService) {}

  @Get('public/catalogs')
  @ApiOkResponse({ description: 'Lista paginada de catálogos' })
  findAllPublic(@Query() query: ListCatalogsQueryDto) {
    return this.catalogsService.findAllPublic(
      query.page,
      query.limit,
      query.categoryId,
      query.search,
      query.sortBy,
      query.sortDir,
    );
  }

  @Get('public/catalogs/:slug')
  @ApiOkResponse({ description: 'Catálogo por slug' })
  async findBySlug(@Param('slug') slug: string) {
    const data = await this.catalogsService.findBySlug(slug);
    return { data };
  }

  @Post('admin/catalogs')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiCreatedResponse({ description: 'Catálogo creado' })
  async create(@Body() dto: CreateCatalogDto) {
    const data = await this.catalogsService.create(dto);
    return { data };
  }

  @Patch('admin/catalogs/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ description: 'Catálogo actualizado' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCatalogDto,
  ) {
    const data = await this.catalogsService.update(id, dto);
    return { data };
  }

  @Delete('admin/catalogs/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.catalogsService.remove(id);
  }
}
