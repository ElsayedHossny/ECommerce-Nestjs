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
import { LoginDTo, SignUpDto } from './Dto/authentication.dto.js';

@Controller('auth')
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    forbidUnknownValues: true,
  }),
)
export class AuthenticationController {
  constructor(private readonly authService: AuthenticationService) {}

  @Post('login')
  async login(@Body(ValidationPipe) body: LoginDTo) {
    const user = await this.authService.login(body);
    return { message: 'login successfully', user };
  }

  @Post('signup')
  async signup(@Body(ValidationPipe) body: SignUpDto) {
    const user = await this.authService.signup(body);
    return { message: 'signup successfully', user };
  }
}
