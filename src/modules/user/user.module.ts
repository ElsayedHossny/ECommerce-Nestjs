import { MiddlewareConsumer, Module, RequestMethod } from '@nestjs/common';
import { UserService } from './user.service.js';
import { UserController } from './user.controller.js';
import {
  AuthenticationMiddleware,
  preAuthMiddleWare,
} from '../../common/middleware/authentication.middleware.js';
import { AuthenticationModule } from '../authentication/authentication.module.js';
import { TokenTypeEnum } from '../../common/enum/security.enum.js';

@Module({
  imports: [AuthenticationModule],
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
