import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomUUID } from 'crypto';
import { UploadFolder } from './dto/signature-request.dto';

export interface UploadSignature {
  signature: string;
  timestamp: number;
  publicId: string;
  apiKey: string;
  cloudName: string;
  folder: string;
}

@Injectable()
export class UploadsService {
  constructor(private readonly config: ConfigService) {}

  createSignature(fileName: string, folder: UploadFolder): UploadSignature {
    const cloudName = this.config.getOrThrow<string>('CLOUDINARY_CLOUD_NAME');
    const apiKey = this.config.getOrThrow<string>('CLOUDINARY_API_KEY');
    const apiSecret = this.config.getOrThrow<string>('CLOUDINARY_API_SECRET');

    const timestamp = Math.floor(Date.now() / 1000);
    const safeBase = fileName
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .slice(0, 80);
    const publicId = `casa-color/${folder}/${safeBase}-${randomUUID().slice(0, 8)}`;
    const folderPath = `casa-color/${folder}`;

    // Cloudinary signed upload: params sorted alphabetically, then + api_secret, SHA-1 hex
    const toSign = `folder=${folderPath}&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
    const signature = createHash('sha1').update(toSign).digest('hex');

    return {
      signature,
      timestamp,
      publicId,
      apiKey,
      cloudName,
      folder: folderPath,
    };
  }
}
