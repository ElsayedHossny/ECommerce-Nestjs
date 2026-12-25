import { Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { UserService } from './user.service.js';
import { AuthenticationGuard } from '../../common/guard/authentication/authentication.guard.js';
import { User } from '../../common/decorator/user.decorator.js';
import { type HUser } from '../../model/user.model.js';
import { AuthorizationGuard } from '../../common/guard/authorization/authorization.guard.js';
import { Token } from '../../common/decorator/token.decorator.js';
import { TokenTypeEnum } from '../../common/enum/security.enum.js';
import { Role } from '../../common/decorator/role.decorator.js';
import { RoleEnum } from '../../common/enum/user.enum.js';

// The Authorization Guard depends on the Authentication Guard to identify the current user.
// Therefore, Authentication must run before Authorization in the guard pipeline.

@UseGuards(AuthenticationGuard, AuthorizationGuard)
@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Token(TokenTypeEnum.ACCESS)
  @Role(RoleEnum.USER)
  @Get('profile')
  getProfile(@User() user: HUser) {
    const data = this.userService.getProfile(user);
    return { data };
  }
  @Post('rotate-token')
  rotateToken() {
    return { message: 'Okay' };
  }
}
