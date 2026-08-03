import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CatalogosPageService } from './catalogos-page.service';
import { UpsertCatalogosPageDto } from './dto/upsert-catalogos-page.dto';

@ApiTags('catalogos-page')
@Controller()
export class CatalogosPageController {
  constructor(private readonly catalogosPageService: CatalogosPageService) {}

  @Get('public/catalogos-page')
  @ApiOkResponse({
    description: 'Contenido de la landing /catalogos (defaults si no hay setting)',
  })
  async getPublic() {
    const data = await this.catalogosPageService.getPublic();
    return { data };
  }

  @Put('admin/catalogos-page')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ description: 'Landing catálogos guardada' })
  async upsert(@Body() dto: UpsertCatalogosPageDto) {
    const data = await this.catalogosPageService.upsert(dto);
    return { data };
  }
}
