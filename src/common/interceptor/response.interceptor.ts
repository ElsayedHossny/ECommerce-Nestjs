import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Response<T> {
  success: boolean;
  message: string;
  data: T;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<
  T,
  Response<T>
> {
  private getMessage(handlerName: string): string {
    const formattedName = handlerName
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .toLowerCase();

    return `${formattedName} successfully`;
  }

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<Response<T>> {
    const handlerName = context.getHandler().name;

    return next.handle().pipe(
      map((data) => ({
        success: true,
        message: this.getMessage(handlerName),
        data,
      })),
    );
  }
}
