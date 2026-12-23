import { RoleEnum } from '../enum/user.enum.js';

export interface ITokenPayload {
  sub: string;
  aud: RoleEnum[];
  iat: number;
  exp: number;
  jti: string;

  tokenType?: 'access' | 'refresh';
}
