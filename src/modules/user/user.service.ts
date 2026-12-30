import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { HUser } from '../../model/user.model.js';
import { CloudService } from '../../common/service/cloud.service.js';
import { IFile } from '../../common/enum/multer.enum.js';
import { UserRepository } from '../../common/repository/user.repository.js';
import { LanguageEnum, logoutEnum } from '../../common/enum/security.enum.js';
import {
  JwtPayloadType,
  TokenService,
} from '../../common/service/token.service.js';
import { ConfigService } from '@nestjs/config';
import { CacheService } from '../../common/service/cache.service.js';
import {
  buildStoragePrefix,
  StorageEntity,
} from '../../common/util/storage/storage-prefix.util.js';
import { IUser } from '../../common/interface/user.interface.js';
import { UpdateProfileDto } from './dto/updateUser.dto.js';
import { IRotateTokenResponse } from './entities/user.entities.js';

@Injectable()
export class UserService {
  constructor(
    private readonly cloudService: CloudService,
    private readonly userRepository: UserRepository,
    private readonly configService: ConfigService,
    private readonly tokenService: TokenService,
    private readonly cacheService: CacheService,
  ) {}
  async getProfile(user: HUser, lang: LanguageEnum): Promise<IUser> {
    const Language = (lang == 0 ? 'EN' : 'AR') as string;
    const data = await this.userRepository.findOne({
      filter: {
        _id: user.id,
      },
    });
    if (!data) {
      throw new BadRequestException('User Not Found');
    }
    return data.toJSON();
  }

  async updateProfile(user: HUser, update: UpdateProfileDto): Promise<IUser> {
    if (update.username) {
      const [firstName, ...lastName] = update.username.trim().split(' ');
      console.log(firstName, lastName);

      user.firstName = firstName;
      user.lastName = lastName.join(' ');
    }

    if (update.phone) {
      user.phone = update.phone;
    }

    await user.save();

    return user.toJSON();
  }

  async uploadProfilePic(user: HUser, file: IFile): Promise<IUser> {
    /*
  1- oldKey from user
  2- make custom path. + upload on cloud
  3- save newKey in DB
  4- delete old Key from cloud

   buildStoragePrefix(StorageEntity.USERS, `${user._id}`, 'profile'),
  `users/${user._id}/profile`,
  */

    const oldKey = user.image;
    const { key: newKey } = await this.cloudService.uploadFile(
      buildStoragePrefix(StorageEntity.USERS, `${user._id}`, 'profile'),
      file,
    );

    try {
      user.image = newKey;
      await user.save();
    } catch (error) {
      await this.cloudService.deleteOneFile(newKey);
      throw error;
    }

    if (oldKey && oldKey !== newKey) {
      try {
        await this.cloudService.deleteOneFile(oldKey);
      } catch (error) {
        throw error;
      }
    }
    return user.toJSON();
  }

  async deleteProfilePic(user: HUser) {
    if (!user.image) {
      throw new NotFoundException('Profile picture not found');
    }

    await this.userRepository.findByIdAndUpdate({
      id: user._id,
      update: {
        $unset: {
          image: 1,
        },
      },
    });

    return await this.cloudService.deleteOneFile(user.image);
  }

  async getFileUrlByKey(user: HUser) {
    if (!user.image) {
      throw new NotFoundException('Profile picture not found');
    }
    return await this.cloudService.getFileUrlByKey(user.image);
  }

  async downloadFileByKey(user: HUser) {
    if (!user.image) {
      throw new NotFoundException('Profile picture not found');
    }
    const ext = user.image.split('.')[1];
    console.log(ext);

    return await this.cloudService.getFileDownloadUrl(
      user.image,
      `${user.username}_profile-picture.${ext}`,
    );
  }

  async rotateToken(
    payload: JwtPayloadType,
    user: HUser,
    issuer: string,
  ): Promise<IRotateTokenResponse> {
    const accessTokenExpire = Number(
      this.configService.get<string>('ACCESS_TOKEN_EXPIRES_IN'),
    );
    const accessExpiresIn = (payload.iat + accessTokenExpire) * 1000;
    const currentTime = Date.now() + 5 * 60000;

    if (currentTime < accessExpiresIn) {
      throw new ConflictException(
        "Can't create new login credentials before access token expires",
      );
    }
    const data = await this.tokenService.createLoginCredentials({
      user,
      issuer,
    });
    await this.tokenService.createRevokeToken({ payload });
    return data;
  }

  async logout(
    payload: JwtPayloadType,
    user: HUser,
    { action = logoutEnum.DEVICE }: { action: logoutEnum },
  ) {
    console.log({ action });
    switch (action) {
      case logoutEnum.ALL:
        user.changeCredentialsTime = new Date();
        await user.save();
        await this.cacheService.del({
          key: await this.cacheService.keys({
            prefix: this.tokenService.userBaseRevokeTokenKey({
              userId: payload.sub,
            }),
          }),
        });
        break;
      default:
        await this.tokenService.createRevokeToken({ payload });
        break;
    }
  }

  async deleteAccount(user: HUser): Promise<{ message: string }> {
    const existingUser = await this.userRepository.findOne({
      filter: {
        id: user.id,
      },
    });
    if (!existingUser) {
      throw new NotFoundException('Account not found');
    }

    const prefix = buildStoragePrefix(StorageEntity.USERS, user.id.toString());
    await this.cloudService.deleteFolder(prefix);
    await this.userRepository.findOneAndDelete({
      filter: {
        id: user.id,
      },
    });

    return {
      message: 'Account deleted successfully',
    };
  }
}
