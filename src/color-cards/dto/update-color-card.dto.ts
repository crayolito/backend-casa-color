import { PartialType } from '@nestjs/swagger';
import { CreateColorCardDto } from './create-color-card.dto';

export class UpdateColorCardDto extends PartialType(CreateColorCardDto) {}
