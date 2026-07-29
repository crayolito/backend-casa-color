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
import { BranchesService } from './branches.service';
import { CreateBranchDto } from './dto/create-branch.dto';
import { ListBranchesQueryDto } from './dto/list-branches-query.dto';
import { UpdateBranchDto } from './dto/update-branch.dto';

@ApiTags('branches')
@Controller()
export class BranchesController {
  constructor(private readonly branchesService: BranchesService) {}

  @Get('public/branches')
  @ApiOkResponse({ description: 'Lista paginada de sucursales' })
  findAllPublic(@Query() query: ListBranchesQueryDto) {
    return this.branchesService.findAllPublic(query.page, query.limit);
  }

  @Get('admin/branches')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ description: 'Lista paginada de sucursales (admin)' })
  findAllAdmin(@Query() query: ListBranchesQueryDto) {
    return this.branchesService.findAllPublic(query.page, query.limit);
  }

  @Post('admin/branches')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiCreatedResponse({ description: 'Sucursal creada' })
  async create(@Body() dto: CreateBranchDto) {
    const data = await this.branchesService.create(dto);
    return { data };
  }

  @Patch('admin/branches/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ description: 'Sucursal actualizada' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBranchDto,
  ) {
    const data = await this.branchesService.update(id, dto);
    return { data };
  }

  @Delete('admin/branches/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.branchesService.remove(id);
  }
}
