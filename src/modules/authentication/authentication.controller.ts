import {
  Body,
  Controller,
  Patch,
  Post,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { AuthenticationService } from './authentication.service.js';
import {
  ConfirmEmailDto,
  forgotPasswordRequest,
  LoginDTo,
  ResendConfirmEmailDto,
  ResetPasswordDTo,
  SignUpDto,
} from './Dto/authentication.dto.js';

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

  @Patch('confirm-email')
  async confirmEmail(@Body() body: ConfirmEmailDto) {
    await this.authService.confirmEmail(body);
    return { message: 'Email Is Confirmed Successfully' };
  }

  @Patch('resend-confirm-email')
  async resendConfirmEmail(@Body() body: ResendConfirmEmailDto) {
    await this.authService.resendConfirmEmail(body);
    return { message: 'forgot-password-request' };
  }

  @Post('forgot-password-request')
  async forgotPasswordRequest(@Body() body: forgotPasswordRequest) {
    await this.authService.forgotPasswordRequest(body);
    return { message: 'forgot-password-request' };
  }

  @Post('confirm-forgot-password')
  async confirmForgotPassword(@Body() body: ConfirmEmailDto) {
    const user = await this.authService.confirmForgotPassword(body);
    return { message: 'confirm-forgot-password', user };
  }

  @Patch('reset-password')
  async resetPassword(@Body() body: ResetPasswordDTo) {
    await this.authService.resetPassword(body);
    return { message: 'confirm-forgot-password' };
  }
}
