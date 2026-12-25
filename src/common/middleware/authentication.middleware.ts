import type { NextFunction, Request, Response } from 'express';

import {
  BadRequestException,
  Injectable,
  NestMiddleware,
  UnauthorizedException,
} from '@nestjs/common';
import { TokenService } from '../service/token.service.js';
import { IAuth } from '../interface/auth.interface.js';
import { TokenTypeEnum } from '../enum/security.enum.js';

@Injectable()
export class AuthenticationMiddleware implements NestMiddleware {
  constructor(private readonly tokenService: TokenService) {}

  async use(
    req: IAuth & { tokenType: TokenTypeEnum },
    res: Response,
    next: NextFunction,
  ) {
    const { authorization } = req.headers;
    if (!authorization) {
      throw new UnauthorizedException('Unauthorized Account');
    }
    const [key, credential] = (authorization.split(' ') || []) as [
      string,
      string,
    ];
    // console.log({ key, credential });

    if (!key || (authorization.split(' ') || []).length < 2) {
      throw new UnauthorizedException('Unauthorized Account');
    }
    switch (key) {
      case 'Bearer': {
        const { user, payload } = await this.tokenService.decodeToken({
          authorization: credential,
          tokenType: req.tokenType,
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
        next(new BadRequestException('Invalid authentication approach'));
    }

    next();
  }
}

export const preAuthMiddleWare = (
  tokenType: TokenTypeEnum = TokenTypeEnum.ACCESS,
) => {
  return (
    req: Request & { tokenType: TokenTypeEnum },
    res: Response,
    next: NextFunction,
  ) => {
    // console.log({ tokenType });

    req.tokenType = tokenType;
    next();
  };
};
