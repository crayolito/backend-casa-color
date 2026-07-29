import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ColorCardsController } from './color-cards.controller';
import { ColorCardsService } from './color-cards.service';
import { ColorCard } from './entities/color-card.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ColorCard])],
  controllers: [ColorCardsController],
  providers: [ColorCardsService],
  exports: [ColorCardsService, TypeOrmModule],
})
export class ColorCardsModule {}
