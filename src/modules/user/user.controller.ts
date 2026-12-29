import {
  Controller,
  Get,
  ParseFilePipe,
  Post,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { UserService } from './user.service.js';
import { User } from '../../common/decorator/user.decorator.js';
import { type HUser } from '../../model/user.model.js';
import { LanguageEnum } from '../../common/enum/security.enum.js';
import { RoleEnum } from '../../common/enum/user.enum.js';
import { Auth } from '../../common/decorator/auth.decorator.js';
import { Language } from '../../common/decorator/lang.decorator.js';
import {
  FileFieldsInterceptor,
  FileInterceptor,
  FilesInterceptor,
} from '@nestjs/platform-express';
import { localFileUpload } from '../../common/util/multer/local.multer.js';
import { MulterInterceptor } from '../../common/interceptor/multer.interceptor.js';
import {
  fileValidation,
  StorageApproachEnum,
} from '../../common/enum/multer.enum.js';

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
  @UseInterceptors(
    FileInterceptor(
      'attachment',
      localFileUpload({ storageApproach: StorageApproachEnum.DISK }),
    ),
    MulterInterceptor({
      customPath: 'users',
      validation: fileValidation.image,
    }),
  )
  uploadFile(
    @UploadedFile(new ParseFilePipe({ fileIsRequired: false }))
    file: Express.Multer.File,
  ) {
    console.log({ file });

    return this.userService.uploadProfilePic(file);
  }

  // @Post('upload')
  // @UseInterceptors(
  //   FilesInterceptor(
  //     'files',
  //     3,
  //     localFileUpload({ storageApproach: StorageApproachEnum.DISK }),
  //   ),
  //   MulterInterceptor({
  //     customPath: 'users',
  //     validation: fileValidation.image,
  //   }),
  // )
  // uploadFile(
  //   @UploadedFiles(new ParseFilePipe({ fileIsRequired: false }))
  //   files: Express.Multer.File[],
  // ) {
  //   console.log({ files });

  //   return files.map(({ buffer, ...fileInfo }) => fileInfo);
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
