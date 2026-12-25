import { Global, Module } from '@nestjs/common';

import { UserModel } from '../../../model/user.model.js';
import { UserRepository } from '../../repository/user.repository.js';
import { ConfigService } from '@nestjs/config';
import { createClient } from 'redis';
import { CacheService } from '../../service/cache.service.js';
import { TokenService } from '../../service/token.service.js';
import { JwtService } from '@nestjs/jwt';
import { SecurityModule } from '../security/security.module.js';
import { SecurityService } from '../security/security.service.js';

@Global()
@Module({
  imports: [UserModel],
  exports: [
    'REDIS_CLIENT',
    CacheService,
    TokenService,
    SecurityService,
    JwtService,
    UserRepository,
  ],
  controllers: [],
  providers: [
    {
      provide: 'REDIS_CLIENT',
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => {
        const client = createClient({
          url: configService.get<string>('REDIS_URL'),
        });

        client.on('error', (err) => console.error('Redis Client Error', err));
        await client.connect();
        console.log('✅ Redis connected');
        return client;
      },
    },
    CacheService,
    TokenService,
    SecurityService,
    JwtService,
    UserRepository,
  ],
})
export class SharedAuthModule {}
