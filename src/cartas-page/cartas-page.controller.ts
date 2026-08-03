import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CartasPageService } from './cartas-page.service';
import { UpsertCartasPageDto } from './dto/upsert-cartas-page.dto';

@ApiTags('cartas-page')
@Controller()
export class CartasPageController {
  constructor(private readonly cartasPageService: CartasPageService) {}

  @Get('public/cartas-page')
  @ApiOkResponse({
    description:
      'Contenido de la página /cartas-de-color (defaults si no hay setting)',
  })
  async getPublic() {
    const data = await this.cartasPageService.getPublic();
    return { data };
  }

  @Put('admin/cartas-page')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ description: 'Página cartas de color guardada' })
  async upsert(@Body() dto: UpsertCartasPageDto) {
    const data = await this.cartasPageService.upsert(dto);
    return { data };
  }
}
