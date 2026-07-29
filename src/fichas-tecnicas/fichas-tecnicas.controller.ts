import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UpsertFichasTecnicasDto } from './dto/upsert-fichas-tecnicas.dto';
import { FichasTecnicasService } from './fichas-tecnicas.service';

@ApiTags('fichas-tecnicas')
@Controller()
export class FichasTecnicasController {
  constructor(private readonly fichasTecnicasService: FichasTecnicasService) {}

  @Get('public/fichas-tecnicas')
  @ApiOkResponse({ description: 'Fichas técnicas resueltas (categorías → catálogos → PDF)' })
  async getPublic() {
    const data = await this.fichasTecnicasService.getPublic();
    return { data };
  }

  @Put('admin/fichas-tecnicas')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ description: 'Configuración de fichas técnicas guardada' })
  async upsert(@Body() dto: UpsertFichasTecnicasDto) {
    const data = await this.fichasTecnicasService.upsert(dto);
    return { data };
  }
}
