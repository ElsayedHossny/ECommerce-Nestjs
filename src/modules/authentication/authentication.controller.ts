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
    return await this.authService.login(body, getIssuer(req));
  }

  @Post('signup')
  async signup(@Body(ValidationPipe) body: SignUpDto) {
    return await this.authService.signup(body);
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
    return data;
  }

  @Patch('confirm-email')
  async confirmEmail(@Body() body: ConfirmEmailDto) {
    return await this.authService.confirmEmail(body);
  }

  @Patch('resend-confirm-email')
  async resendConfirmEmail(@Body() body: ResendConfirmEmailDto) {
    return await this.authService.resendConfirmEmail(body);
  }

  @Post('forgot-password-request')
  async forgotPasswordRequest(@Body() body: forgotPasswordRequest) {
    return await this.authService.forgotPasswordRequest(body);
  }

  @Post('confirm-forgot-password')
  async confirmForgotPassword(@Body() body: ConfirmEmailDto) {
    return await this.authService.confirmForgotPassword(body);
  }

  @Patch('reset-password')
  async resetPassword(@Body() body: ResetPasswordDTo) {
    return await this.authService.resetPassword(body);
  }
}
