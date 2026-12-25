import { Request } from 'express';
import { HUser } from '../../model/user.model.js';
import { JwtPayloadType } from '../service/token.service.js';

export type ctxType = 'http' | 'ws' | 'gpl';

export interface IAuth extends Request {
  user: HUser;
  payload: JwtPayloadType;
}
