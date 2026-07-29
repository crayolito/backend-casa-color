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
import { ColorCardsService } from './color-cards.service';
import { CreateColorCardDto } from './dto/create-color-card.dto';
import { ListColorCardsQueryDto } from './dto/list-color-cards-query.dto';
import { UpdateColorCardDto } from './dto/update-color-card.dto';

@ApiTags('color-cards')
@Controller()
export class ColorCardsController {
  constructor(private readonly colorCardsService: ColorCardsService) {}

  @Get('public/color-cards')
  @ApiOkResponse({ description: 'Lista paginada de cartas de color' })
  findAllPublic(@Query() query: ListColorCardsQueryDto) {
    return this.colorCardsService.findAllPublic(query.page, query.limit);
  }

  @Get('admin/color-cards')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ description: 'Lista paginada de cartas de color (admin)' })
  findAllAdmin(@Query() query: ListColorCardsQueryDto) {
    return this.colorCardsService.findAllPublic(query.page, query.limit);
  }

  @Post('admin/color-cards')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiCreatedResponse({ description: 'Carta de color creada' })
  async create(@Body() dto: CreateColorCardDto) {
    const data = await this.colorCardsService.create(dto);
    return { data };
  }

  @Patch('admin/color-cards/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ description: 'Carta de color actualizada' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateColorCardDto,
  ) {
    const data = await this.colorCardsService.update(id, dto);
    return { data };
  }

  @Delete('admin/color-cards/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.colorCardsService.remove(id);
  }
}
