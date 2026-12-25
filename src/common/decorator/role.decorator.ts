import { SetMetadata } from '@nestjs/common';
import { TokenTypeEnum } from '../enum/security.enum.js';
import { RoleEnum } from '../enum/user.enum.js';

export const RoleName = 'RoleType';

export const Role = (value: RoleEnum = RoleEnum.USER) => {
  return SetMetadata(RoleName, value);
};
