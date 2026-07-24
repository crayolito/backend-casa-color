import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, IsString, MaxLength, Min } from 'class-validator';

export class HomeDestinationDto {
  @ApiProperty({ enum: ['category', 'catalog', 'product'] })
  @IsIn(['category', 'catalog', 'product'])
  type: 'category' | 'catalog' | 'product';

  @ApiProperty()
  @IsInt()
  @Min(1)
  id: number;

  @ApiProperty()
  @IsString()
  @MaxLength(220)
  slug: string;

  @ApiProperty()
  @IsString()
  @MaxLength(200)
  name: string;
}
