import { Body, Controller, Param, Post, Query, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthenticationService } from './authentication.service.js';

@Controller('auth')
export class AuthenticationController {
  constructor(private readonly authService: AuthenticationService) {}

  @Post('login/:id')
  login(
    @Res({ passthrough: true }) res: Response,
    @Req() req: Request,
    @Body() body: any,
    @Param() params: any,
    @Query() query: any,
  ) {
    res.status(200);

    const message = this.authService.login();

    return {
      message,
      body,
      params,
      query,
    };
  }

  @Post('signup')
  signup() {
    console.log('signup successfully');
    return { message: 'signup successfully' };
  }
}
