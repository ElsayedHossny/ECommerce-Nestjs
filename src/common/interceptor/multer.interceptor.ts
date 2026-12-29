import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  BadRequestException,
  mixin,
} from '@nestjs/common';
import { Observable } from 'rxjs';

import { processMulterUpload } from '../util/multer/local.multer.js';

export const MulterInterceptor = ({
  isRequired = true,
  customPath = 'general',
  validation = [],
}: {
  isRequired?: boolean;
  customPath?: string;
  validation: string[];
}) => {
  @Injectable()
  class LocalMulterInterceptor implements NestInterceptor {
    async intercept(
      context: ExecutionContext,
      next: CallHandler,
    ): Promise<Observable<any>> {
      ///

      try {
        await processMulterUpload({
          req: context.switchToHttp().getRequest(),
          customPath,
          validation,
          isRequired,
        });
      } catch (error: any) {
        throw new BadRequestException(error.message);
      }

      return next.handle().pipe();
    }
  }

  return mixin(LocalMulterInterceptor);
};
