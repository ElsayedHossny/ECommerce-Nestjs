import { MiddlewareConsumer, Module, RequestMethod } from '@nestjs/common';
import { UserService } from './user.service.js';
import { UserController } from './user.controller.js';

import { MulterModule } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { Request } from 'express';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';

@Module({
  imports: [
    MulterModule.register({
      storage: diskStorage({
        destination: function (
          req: Request,
          file: Express.Multer.File,
          callback: Function,
        ) {
          callback(null, resolve('/uploads'));
        },
        filename: function (
          req: Request,
          file: Express.Multer.File,
          callback: Function,
        ) {
          callback(null, randomUUID() + '_' + file.originalname);
        },
      }),
    }),
  ],
  exports: [UserService],
  providers: [UserService],
  controllers: [UserController],
})
export class UserModule {
  configure(consumer: MiddlewareConsumer) {
    // consumer
    //   .apply(preAuthMiddleWare(TokenTypeEnum.ACCESS), AuthenticationMiddleware)
    //   .exclude({
    //     method: RequestMethod.POST,
    //     path: 'user/rotate-token',
    //   })
    //   .forRoutes(UserController);

    // consumer
    //   .apply(preAuthMiddleWare(TokenTypeEnum.REFRESH), AuthenticationMiddleware)
    //   .forRoutes({
    //     method: RequestMethod.POST,
    //     path: 'user/rotate-token',
    //   });
  }
}
