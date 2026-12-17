import { Transform, Type } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsStrongPassword,
  ValidateIf,
} from 'class-validator';

import { IsMatch } from '../../../common/decorator/match.decorator.js';

export class QueryLoginDto {
  @IsOptional()
  @Transform(({ value }) => {
    console.log('query :::: ', typeof value);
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

  @IsStrongPassword({ minUppercase: 2 })
  @IsNotEmpty()
  password: string;
}

export class SignUpDto extends LoginDTo {
  @IsString()
  @IsNotEmpty()
  username: string;

  @IsString()
  @IsNotEmpty()
  phone: string;

  @ValidateIf((value) => {
    return value.password;
  })
  @IsMatch('password')
  confirmPassword: string;

  @IsOptional()
  @IsMatch('email')
  confirmEmail?: string;
}
