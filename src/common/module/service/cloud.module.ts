import { ConfigModule } from '@nestjs/config';
import { CloudService } from '../../service/cloud.service.js';
import { R2Service } from '../../service/r2.service.js';
import { S3Service } from '../../service/s3.service.js';
import { Module } from '@nestjs/common';

@Module({
  imports: [ConfigModule],
  providers: [S3Service, R2Service, CloudService],
  exports: [S3Service, R2Service, CloudService],
})
export class CloudModule {}
