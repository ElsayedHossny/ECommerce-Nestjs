import { SetMetadata } from '@nestjs/common';
import { RoleEnum } from '../enum/user.enum.js';

export const RoleName = 'RoleType';

export const Role = (value: RoleEnum = RoleEnum.USER) => {
  return SetMetadata(RoleName, value);
};
