import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ctxType, IAuth } from '../../interface/auth.interface.js';
import { TokenService } from '../../service/token.service.js';
import { Reflector } from '@nestjs/core';
import { TokenTypeEnum } from '../../enum/security.enum.js';
import { TokenTypeName } from '../../decorator/token.decorator.js';

@Injectable()
export class AuthenticationGuard implements CanActivate {
  constructor(
    private readonly tokenService: TokenService,
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      // (getType) type of req

      const tokenType =
        this.reflector.getAllAndOverride<TokenTypeEnum>(TokenTypeName, [
          context.getHandler(),
          context.getClass(),
        ]) ?? TokenTypeEnum.ACCESS;

      // console.log({ tokenType });

      const ctxTypeValue: ctxType = context.getType();
      let req!: IAuth;
      let authorizationBearerToken!: string;
      switch (ctxTypeValue) {
        case 'http':
          req = context.switchToHttp().getRequest();
          authorizationBearerToken = req.headers.authorization as string;
          break;
        default:
          throw new UnauthorizedException(
            'missing authorizationBearerToken Token',
          );
          break;
      }

      if (!authorizationBearerToken) {
        throw new UnauthorizedException('Unauthorized Account');
      }

      const [key, credential] = (authorizationBearerToken.split(' ') || []) as [
        string,
        string,
      ];

      if (!key || (authorizationBearerToken.split(' ') || []).length < 2) {
        throw new UnauthorizedException('Unauthorized Account');
      }
      switch (key) {
        case 'Bearer': {
          const { user, payload } = await this.tokenService.decodeToken({
            authorization: credential,
            tokenType,
          });
          req.user = user;
          req.payload = payload;
          // console.log({ user, payload });
          break;
        }
        case 'Basic': {
          const [email, password] = Buffer.from(credential, 'base64')
            .toString()
            ?.split(':') as [string, string];
          req.user = await this.tokenService.basicAuth({ email, password });
          break;
        }
        default:
          new BadRequestException('Invalid authentication approach');
      }

      return true;
    } catch (error: any) {
      throw new UnauthorizedException(error.message);
    }
  }
}
