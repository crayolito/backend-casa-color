import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SignatureRequestDto } from './dto/signature-request.dto';
import { UploadsService } from './uploads.service';

@ApiTags('uploads')
@Controller('admin/uploads')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post('signature')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOkResponse({ description: 'Firma Cloudinary para upload directo' })
  createSignature(@Body() dto: SignatureRequestDto) {
    const data = this.uploadsService.createSignature(dto.fileName, dto.folder);
    return { data };
  }
}
