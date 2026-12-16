import {
  PipeTransform,
  Injectable,
  ArgumentMetadata,
  BadRequestException,
  Scope,
} from '@nestjs/common';
import { ZodType } from 'zod';
import { loginZodDto } from '../../modules/authentication/Dto/auth.dto.js';

@Injectable({
  scope: Scope.DEFAULT,
})
export class CValidationPipe implements PipeTransform {
  constructor(private readonly schema: ZodType) {}
  transform(value: loginZodDto, metadata: ArgumentMetadata) {
    const parsedValue = this.schema.safeParse(value);
    console.log({ value, metadata, parsedValue });
    /**
     * make you validation like : if (password !== confirmPassword)
     */

    if (!parsedValue.success) {
      throw new BadRequestException({
        message: 'Validation failed',
        cause: {
          issues: parsedValue.error.issues,
        },
      });
    }
    return parsedValue.data;
  }
}
