import { ConfigService } from '@nestjs/config';

import { Injectable } from '@nestjs/common';
import { StorageAWSClient } from '../client/storage.client.js';

@Injectable()
export class S3Service extends StorageAWSClient {
  constructor(private readonly configService: ConfigService) {
    super({
      region: configService.get<string>('AWS_REGION') as string,
      accessKeyId: configService.get<string>('AWS_ACCESS_KEY_ID') as string,
      secretAccessKey: configService.get<string>(
        'AWS_SECRET_ACCESS_KEY',
      ) as string,
      bucketName: configService.get<string>('AWS_BUCKET_NAME') as string,
    });
  }
}
