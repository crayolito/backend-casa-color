import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminSearchService } from './admin-search.service';
import { AdminSearchQueryDto } from './dto/admin-search-query.dto';

@ApiTags('admin-search')
@Controller()
export class AdminSearchController {
  constructor(private readonly adminSearchService: AdminSearchService) {}

  @Get('admin/search')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ description: 'Búsqueda global admin (productos, catálogos, categorías)' })
  async search(@Query() query: AdminSearchQueryDto) {
    const data = await this.adminSearchService.search(query.q);
    return { data };
  }
}
