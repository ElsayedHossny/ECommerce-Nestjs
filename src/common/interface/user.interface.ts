import { LanguageEnum } from '../enum/security.enum.js';
import {
  GenderEnum,
  ProviderEnum,
  RoleEnum,
  UserStatusEnum,
} from '../enum/user.enum.js';

// export interface IUser extends Document {
//   firstName: string;
//   lastName: string;
//   username?: string;
//   email: string;
//   password: string;
//   gender: GenderEnum;
//   role: RoleEnum;
//   provider: ProviderEnum;

//   fcmToken?: string;
//   googleSub?: string;

//   phone?: string;
//   DOB?: Date;
//   confirmEmail?: string;
//   image?: string;
//   coverImage?: string[];
//   changeCredentialsTime?: Date;
//   createdAt: string;
//   updateAt: string;
// }

export interface IUser {
  status: UserStatusEnum;
  changeStatusAt?: Date;
  extra?: { name: string };
  firstName: string;
  lastName: string;
  username?: string;
  email: string;
  password: string;
  gender: GenderEnum;
  role: RoleEnum;
  lang?: LanguageEnum;
  provider: ProviderEnum;
  phone?: string;
  DOB?: Date;
  confirmEmail?: string;
  image?: string;
  coverImage?: string[];
  changeCredentialsTime?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}
