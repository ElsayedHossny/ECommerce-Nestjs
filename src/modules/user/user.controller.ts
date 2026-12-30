import {
  Body,
  Controller,
  Delete,
  Get,
  ParseFilePipe,
  Patch,
  Post,
  Req,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { UserService } from './user.service.js';
import { User } from '../../common/decorator/user.decorator.js';
import { type HUser } from '../../model/user.model.js';
import {
  LanguageEnum,
  TokenTypeEnum,
} from '../../common/enum/security.enum.js';
import { RoleEnum } from '../../common/enum/user.enum.js';
import { Auth } from '../../common/decorator/auth.decorator.js';
import { Language } from '../../common/decorator/lang.decorator.js';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { localFileUpload } from '../../common/util/multer/local.multer.js';
import { MulterInterceptor } from '../../common/interceptor/multer.interceptor.js';
import {
  fileValidation,
  StorageApproachEnum,
} from '../../common/enum/multer.enum.js';
import { getIssuer } from '../../common/util/issuer.js';
import type { IAuth } from '../../common/interface/auth.interface.js';
import { UpdateProfileDto } from './dto/updateUser.dto.js';

// The Authorization Guard depends on the Authentication Guard to identify the current user.
// Therefore, Authentication must run before Authorization in the guard pipeline.

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}
  ////////////////////////////////////////////////////////////////////////////////////////////////////////////
  @Auth(RoleEnum.USER)
  @Get('profile')
  getProfile(@User() user: HUser, @Language() lang: LanguageEnum) {
    return this.userService.getProfile(user, lang);
  }

  @Auth(RoleEnum.USER)
  @Patch('update-profile')
  updateProfile(@User() user: HUser, @Body() body: UpdateProfileDto) {
    console.log(body);

    return this.userService.updateProfile(user, body);
  }

  ////////////////////////////////////////////////////////////////////////////////////////////////////////////
  @Patch('upload-profile-picture')
  @Auth(RoleEnum.USER)
  @UseInterceptors(
    FileInterceptor('attachment', localFileUpload({})),
    MulterInterceptor({
      customPath: 'users',
      validation: fileValidation.image,
    }),
  )
  uploadFile(
    @User() user: HUser,
    @UploadedFile(new ParseFilePipe({ fileIsRequired: false }))
    file: Express.Multer.File,
  ) {
    return this.userService.uploadProfilePic(user, file);
  }

  ////////////////////////////////////////////////////////////////////////////////////////////////////////////
  @Get('get-profile-picture')
  @Auth(RoleEnum.USER)
  async getProfilePicture(@User() user: HUser) {
    return await this.userService.getFileUrlByKey(user);
  }
  ////////////////////////////////////////////////////////////////////////////////////////////////////////////
  @Delete('delete-profile-picture')
  @Auth(RoleEnum.USER)
  deleteProfilePic(@User() user: HUser) {
    return this.userService.deleteProfilePic(user);
  }
  ////////////////////////////////////////////////////////////////////////////////////////////////////////////
  @Get('download-profile-picture')
  @Auth(RoleEnum.USER)
  async downloadFileByKey(@User() user: HUser) {
    return await this.userService.downloadFileByKey(user);
  }

  ////////////////////////////////////////////////////////////////////////////////////////////////////////////
  @Auth(RoleEnum.USER, TokenTypeEnum.REFRESH)
  @Post('rotate-token')
  async rotateToken(@Req() req: IAuth, @User() user: HUser) {
    return await this.userService.rotateToken(
      req.payload,
      user,
      getIssuer(req),
    );
  }
  ////////////////////////////////////////////////////////////////////////////////////////////////////////////
  @Auth(RoleEnum.USER)
  @Post('logout')
  async logout(@Req() req: IAuth, @User() user: HUser) {
    return await this.userService.logout(req.payload, user, {
      action: req.body,
    });
  }
  ////////////////////////////////////////////////////////////////////////////////////////////////////////////

  @Auth(RoleEnum.USER)
  @Delete('delete-account')
  async delete(@User() user: HUser) {
    return await this.userService.deleteAccount(user);
  }
  ////////////////////////////////////////////////////////////////////////////////////////////////////////////

  // @Patch('upload-profile-picture')
  // @Auth(RoleEnum.USER)
  // @UseInterceptors(
  //   FilesInterceptor(
  //     'attachments',
  //     3,
  //     localFileUpload({
  //       maxFileSize: 5,
  //       storageApproach: StorageApproachEnum.DISK,
  //     }),
  //   ),
  //   MulterInterceptor({
  //     customPath: 'users',
  //     validation: fileValidation.image,
  //   }),
  // )
  // uploadFiles(
  //   @User() user: HUser,
  //   @UploadedFiles(new ParseFilePipe({ fileIsRequired: false }))
  //   files: Express.Multer.File[],
  // ) {
  //    return this.userService.uploadCovers(user, files);
  // }

  // @Post('upload')
  // @UseInterceptors(
  //   FileFieldsInterceptor(
  //     [
  //       { name: 'attachment', maxCount: 1 },
  //       { name: 'attachments', maxCount: 3 },
  //     ],
  //     localFileUpload({ storageApproach: StorageApproachEnum.DISK }),
  //   ),
  //   MulterInterceptor({
  //     customPath: 'users',
  //     validation: fileValidation.image,
  //   }),
  // )
  // uploadFile(
  //   @UploadedFiles()
  //   files: {
  //     avatar?: Express.Multer.File[];
  //     attachments?: Express.Multer.File[];
  //   },
  // ) {
  //   return Object.fromEntries(
  //     Object.entries(files).map(([field, fieldFiles]) => [
  //       field,
  //       fieldFiles?.map(({ buffer, ...fileInfo }) => fileInfo),
  //     ]),
  //   );
  // }
}
