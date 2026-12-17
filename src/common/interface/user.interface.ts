import {
  GenderEnum,
  ProviderEnum,
  RoleEnum,
  UserStatusEnum,
} from '../enum/user.enum.js';

export interface IUser {
  firstName: string;
  lastName: string;
  username?: string;
  email: string;
  password: string;
  gender: GenderEnum;
  role: RoleEnum;
  provider: ProviderEnum;
  phone?: string;
  DOB?: Date;
  confirmEmail?: string;
  image?: string;
  coverImage?: string[];
  changeCredentialsTime?: Date;
  createdAt?: Date;
  updatedAt?: Date;
  status: UserStatusEnum;
  changeStatusAt?: Date;
}
