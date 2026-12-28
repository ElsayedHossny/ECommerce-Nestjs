import { Injectable } from '@nestjs/common';
import { HUser } from '../../model/user.model.js';

@Injectable()
export class UserService {
  getProfile(user: HUser) {
    return user;
  }
}
