import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { TokenService } from '../../service/token.service.js';
import { Reflector } from '@nestjs/core';

import { ctxType } from '../../interface/auth.interface.js';
import { HUser } from '../../../model/user.model.js';
import { RoleName } from '../../decorator/role.decorator.js';
import { RoleEnum } from '../../enum/user.enum.js';

@Injectable()
export class AuthorizationGuard implements CanActivate {
  constructor(
    private readonly tokenService: TokenService,
    private reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    try {
      // (getType) type of req

      const accessRole =
        this.reflector.getAllAndOverride<RoleEnum>(RoleName, [
          context.getHandler(),
          context.getClass(),
        ]) ?? RoleEnum.USER;

      const ctxTypeValue: ctxType = context.getType();
      let user!: HUser;
      switch (ctxTypeValue) {
        case 'http':
          user = context.switchToHttp().getRequest().user;
          break;
        default:
          throw new UnauthorizedException(
            'missing authorizationBearerToken Token',
          );
      }

      /**
       * (with user and Admin) if Admin all Allow
       * user.role =1
       * accessRole =1
       */

      return user?.role != null && user.role >= accessRole;
    } catch (error: any) {
      return false;
    }
  }
}
