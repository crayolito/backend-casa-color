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
import { CreateProductDto } from './dto/create-product.dto';
import { ListProductsQueryDto } from './dto/list-products-query.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductsService } from './products.service';

@ApiTags('products')
@Controller()
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get('public/products')
  @ApiOkResponse({ description: 'Lista paginada de productos activos' })
  findAllPublic(@Query() query: ListProductsQueryDto) {
    return this.productsService.findAllPublic(
      query.page,
      query.limit,
      query.catalogId,
      query.categoryId,
      query.search,
    );
  }

  @Get('public/products/:slug')
  @ApiOkResponse({ description: 'Producto por slug con atributos' })
  async findBySlug(@Param('slug') slug: string) {
    const data = await this.productsService.findBySlug(slug);
    return { data };
  }

  @Get('admin/products')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ description: 'Lista admin (incluye inactivos)' })
  findAllAdmin(@Query() query: ListProductsQueryDto) {
    return this.productsService.findAllAdmin(
      query.page,
      query.limit,
      query.catalogId,
      query.categoryId,
      query.search,
      query.isActive,
    );
  }

  @Get('admin/products/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ description: 'Producto por id (incluye inactivos)' })
  async findById(@Param('id', ParseIntPipe) id: number) {
    const data = await this.productsService.findByIdAdmin(id);
    return { data };
  }

  @Post('admin/products')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiCreatedResponse({ description: 'Producto creado' })
  async create(@Body() dto: CreateProductDto) {
    const data = await this.productsService.create(dto);
    return { data };
  }

  @Patch('admin/products/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ description: 'Producto actualizado' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductDto,
  ) {
    const data = await this.productsService.update(id, dto);
    return { data };
  }

  @Delete('admin/products/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.productsService.remove(id);
  }
}
