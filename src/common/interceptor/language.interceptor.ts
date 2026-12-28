import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  RequestTimeoutException,
} from '@nestjs/common';
import { Observable, throwError, TimeoutError } from 'rxjs';
import { catchError, tap, timeout } from 'rxjs/operators';
import { LanguageEnum } from '../enum/security.enum.js';

@Injectable()
export class LanguageInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    switch (context.getType()) {
      case 'http':
        const req = context.switchToHttp().getRequest();
        req.headers['accept-language'] = Number(
          req?.headers['accept-language'] ?? req?.user?.lang ?? LanguageEnum.EN,
        ) as LanguageEnum;
        break;
      default:
        break;
    }

    const now = Date.now();
    return next.handle().pipe(
      timeout(5000),
      catchError((err) => {
        if (err instanceof TimeoutError) {
          return throwError(() => new RequestTimeoutException());
        }
        return throwError(() => err);
      }),
      tap(() => console.log(`After... ${Date.now() - now}ms`)),
    );
  }
}
