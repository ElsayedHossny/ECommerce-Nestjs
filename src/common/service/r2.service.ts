import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { StorageAWSClient } from '../client/storage.client.js';

@Injectable()
export class R2Service extends StorageAWSClient {
  constructor(configService: ConfigService) {
    super({
      region: configService.getOrThrow<string>('R2_REGION'),
      endpoint: configService.getOrThrow<string>('R2_ENDPOINT'),
      accessKeyId: configService.getOrThrow<string>('R2_ACCESS_KEY_ID'),
      secretAccessKey: configService.getOrThrow<string>('R2_SECRET_ACCESS_KEY'),
      bucketName: configService.getOrThrow<string>('R2_BUCKET_NAME'),
    });
  }
}
