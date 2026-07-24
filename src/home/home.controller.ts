import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { HomeService } from './home.service';

@ApiTags('home')
@Controller()
export class HomeController {
  constructor(private readonly homeService: HomeService) {}

  @Get('public/home')
  @Header('Cache-Control', 'no-store, no-cache, must-revalidate')
  @Header('Pragma', 'no-cache')
  @ApiOkResponse({ description: 'Configuración agregada del home público' })
  async getHome() {
    const data = await this.homeService.getAggregatedHome();
    return { data };
  }

  @Put('admin/home/:section')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ description: 'Sección del home upsert' })
  async upsertSection(
    @Param('section') section: string,
    @Body() body: Record<string, unknown>,
  ) {
    const data = await this.homeService.upsertSection(section, body);
    return { data };
  }
}
