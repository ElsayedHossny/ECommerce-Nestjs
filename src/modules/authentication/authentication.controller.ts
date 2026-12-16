import {
  BadRequestException,
  Body,
  Controller,
  Post,
  Query,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { AuthenticationService } from './authentication.service.js';
import { LoginDTo, QueryLoginDto } from './Dto/authentication.dto.js';

@Controller('auth')
export class AuthenticationController {
  constructor(private readonly authService: AuthenticationService) {}

  // @UsePipes(
  //   new ValidationPipe({
  //     whitelist: true,
  //     forbidNonWhitelisted: true,
  //     forbidUnknownValues: true,
  //     // skipMissingProperties: true,
  //   }),
  // )
  @Post('login{/:id}')
  login(
    @Body(
      new ValidationPipe({
        // disableErrorMessages: true,
        // exceptionFactory(errors) {
        //   throw new BadRequestException({
        //     message: 'invalid',
        //     cause: { issues: errors },
        //   });
        // },
        // dismissDefaultMessages: true,

        whitelist: true,
        forbidNonWhitelisted: true,
        forbidUnknownValues: true,
        transform: false,
        // skipMissingProperties: true,
      }),
    )
    body: LoginDTo,
    @Query(new ValidationPipe({ transform: false })) query: QueryLoginDto,
  ) {
    const message = this.authService.login();
    return {
      message,
      body,
      query,
    };
  }

  @Post('signup')
  signup() {
    console.log('signup successfully');
    return { message: 'signup successfully' };
  }
}
