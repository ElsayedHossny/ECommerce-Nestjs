import {
  Body,
  Controller,
  Post,
  StandardSchemaValidationPipe,
  UsePipes,
} from '@nestjs/common';

import * as validators from './authentication.validation.js';
import { AuthenticationService } from './authentication.service.js';
import type { loginDto } from './Dto/auth.dto.js';
import { CValidationPipe } from '../../common/pipe/custom.validation.pipe.js';

@Controller('auth')
export class AuthenticationController {
  constructor(private readonly authService: AuthenticationService) {}

  @UsePipes(new StandardSchemaValidationPipe({ transform: false }))
  @Post('login{/:id}')
  login(
    // @Body(new CValidationPipe(validators.loginSchema))
    @Body({ schema: validators.loginSchema })
    body: loginDto,
  ) {
    const message = this.authService.login();

    return {
      message,
      body,
    };
  }

  @Post('signup')
  signup() {
    console.log('signup successfully');
    return { message: 'signup successfully' };
  }
}
