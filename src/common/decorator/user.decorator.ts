import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { HUser } from '../../model/user.model.js';

export const User = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const ctxType = ctx.getType();
    let user!: HUser;

    switch (ctxType) {
      case 'http':
        user = ctx.switchToHttp().getRequest().user;
        break;

      case 'ws':
        user = ctx.switchToWs().getClient().data.user;
        break;

      default:
        break;
    }

    return user;
  },
);
