import { Transform, Type } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsStrongPassword,
} from 'class-validator';

export class QueryLoginDto {
  @IsOptional()
  @Transform(({ value }) => {
    return Number(value);
  })
  page?: number = 1;

  @Type(() => Number)
  @IsOptional()
  limit?: number = 5;
}

export class LoginDTo {
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @Transform(({ value }) => {
    if (value == 'false') return false;
    if (value == 'true') return true;
    return value;
  })
  @IsNotEmpty()
  isAdmin: boolean;

  @IsStrongPassword({ minUppercase: 2 })
  @IsNotEmpty()
  password: string;
}
