import { Module } from '@nestjs/common';
import { AuthenticationService } from './authentication.service.js';
import { AuthenticationController } from './authentication.controller.js';
import { UserModel } from '../../model/user.model.js';
import { UserRepository } from '../../common/repository/user.repository.js';
import { SecurityModule } from '../../common/module/security.module.js';
import { ConfigService } from '@nestjs/config';
import { createClient } from 'redis';
import { CacheService } from '../../common/service/cache.service.js';
import { EmailService } from '../../common/service/email.service.js';
import { TokenService } from '../../common/service/token.service.js';
import { JwtService } from '@nestjs/jwt';
import { OAuth2Client } from 'google-auth-library';

@Module({
  imports: [UserModel, SecurityModule],
  exports: [
    'REDIS_CLIENT',
    AuthenticationService,
    CacheService,
    EmailService,
    TokenService,
    JwtService,
    UserRepository,
    OAuth2Client,
  ],
  controllers: [AuthenticationController],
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
    EmailService,
    TokenService,
    AuthenticationService,
    JwtService,
    OAuth2Client,
    UserRepository,
  ],
})
export class AuthenticationModule {}
