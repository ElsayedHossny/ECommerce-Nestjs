import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common';
import { RoleEnum } from '../enum/user.enum.js';
import { AuthenticationGuard } from '../guard/authentication/authentication.guard.js';
import { AuthorizationGuard } from '../guard/authorization/authorization.guard.js';
import { TokenTypeEnum } from '../enum/security.enum.js';

/**
 *  @UseGuards(AuthenticationGuard, AuthorizationGuard)
 *  @Token(TokenTypeEnum.ACCESS)
 *  @Role(RoleEnum.USER)
 *  All this Replace to :
 *  @Auth(TokenTypeEnum.ACCESS, RoleEnum.USER)
 */

export const TokenTypeName = 'tokenType';
export const RoleName = 'RoleType';

export const Auth = (role: RoleEnum, tokenType?: TokenTypeEnum) => {
  return applyDecorators(
    SetMetadata(TokenTypeName, tokenType),
    SetMetadata(RoleName, role),
    UseGuards(AuthenticationGuard, AuthorizationGuard),
  );
};
