import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UpsertEmpresaDto } from './dto/upsert-empresa.dto';
import { EmpresaService } from './empresa.service';

@ApiTags('empresa')
@Controller()
export class EmpresaController {
  constructor(private readonly empresaService: EmpresaService) {}

  @Get('public/empresa')
  @ApiOkResponse({
    description: 'Contenido de la página Empresa (defaults si no hay setting)',
  })
  async getPublic() {
    const data = await this.empresaService.getPublic();
    return { data };
  }

  @Put('admin/empresa')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ description: 'Contenido de Empresa guardado' })
  async upsert(@Body() dto: UpsertEmpresaDto) {
    const data = await this.empresaService.upsert(dto);
    return { data };
  }
}
