import {
  Controller,
  Get,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { UserService } from './user.service.js';
import { User } from '../../common/decorator/user.decorator.js';
import { type HUser } from '../../model/user.model.js';
import { LanguageEnum } from '../../common/enum/security.enum.js';
import { RoleEnum } from '../../common/enum/user.enum.js';
import { Auth } from '../../common/decorator/auth.decorator.js';
import { Language } from '../../common/decorator/lang.decorator.js';
import { FileInterceptor } from '@nestjs/platform-express';

// The Authorization Guard depends on the Authentication Guard to identify the current user.
// Therefore, Authentication must run before Authorization in the guard pipeline.

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Auth(RoleEnum.USER)
  @Get('profile')
  getProfile(@User() user: HUser, @Language() lang: LanguageEnum) {
    return this.userService.getProfile(user);
  }

  @Auth(RoleEnum.ADMIN)
  @Post('rotate-token')
  rotateToken() {
    return { message: 'Okay' };
  }

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  uploadFile(@UploadedFile() file: Express.Multer.File) {
    console.log(file);
  }
}
