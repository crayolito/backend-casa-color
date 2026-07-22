import { ConfigService } from '@nestjs/config';
import { UploadsService } from './uploads.service';

describe('UploadsService', () => {
  const config = {
    getOrThrow: jest.fn((key: string) => {
      const map: Record<string, string> = {
        CLOUDINARY_CLOUD_NAME: 'demo',
        CLOUDINARY_API_KEY: 'key123',
        CLOUDINARY_API_SECRET: 'secret-min-10',
      };
      return map[key];
    }),
  };

  const service = new UploadsService(config as unknown as ConfigService);

  it('creates a signature with allowlisted folder', () => {
    const result = service.createSignature('foto.jpg', 'products');
    expect(result.cloudName).toBe('demo');
    expect(result.apiKey).toBe('key123');
    expect(result.folder).toBe('casa-color/products');
    expect(result.publicId).toContain('casa-color/products/');
    expect(result.signature).toMatch(/^[a-f0-9]{40}$/);
    expect(result.timestamp).toBeGreaterThan(0);
  });
});
