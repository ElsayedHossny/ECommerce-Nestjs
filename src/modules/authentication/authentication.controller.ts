import {
  Body,
  Controller,
  Patch,
  Post,
  Req,
  Res,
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
  SignupWithGmail,
} from './Dto/authentication.dto.js';
import { getIssuer } from '../../common/util/issuer.js';
import { type Response, type Request } from 'express';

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
  async login(@Req() req: Request, @Body(ValidationPipe) body: LoginDTo) {
    const user = await this.authService.login(body, getIssuer(req));
    return { message: 'login successfully', user };
  }

  @Post('signup')
  async signup(@Body(ValidationPipe) body: SignUpDto) {
    const user = await this.authService.signup(body);
    return { message: 'signup successfully', user };
  }

  @Post('signup-with-gmail')
  async signupWithGmail(
    @Req() req: Request,
    @Body() body: SignupWithGmail,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { data, status } = await this.authService.signupWithGmail(
      body,
      getIssuer(req),
    );

    res.status(status);
    return { message: 'Signup With Gmail Successfully', data };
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
