import { InjectModel } from '@nestjs/mongoose';
import { IUser } from '../interface/user.interface.js';

import { User } from '../../model/user.model.js';
import { Model } from 'mongoose';
import { DatabaseRepository } from './base.repository.js';
import { Injectable } from '@nestjs/common';

@Injectable()
export class UserRepository extends DatabaseRepository<IUser> {
  constructor(@InjectModel(User.name) protected readonly model: Model<IUser>) {
    super(model);
  }
}
