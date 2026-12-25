import { SetMetadata } from '@nestjs/common';
import { TokenTypeEnum } from '../enum/security.enum.js';

export const TokenTypeName = 'tokenType';

export const Token = (value: TokenTypeEnum = TokenTypeEnum.ACCESS) => {
  return SetMetadata(TokenTypeName, value);
};
