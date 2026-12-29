import { Injectable } from '@nestjs/common';
import { HUser } from '../../model/user.model.js';
import { CloudService } from '../../common/service/cloud.service.js';
import { IFile } from '../../common/enum/multer.enum.js';

@Injectable()
export class UserService {
  constructor(private readonly cloudService: CloudService) {}
  getProfile(user: HUser) {
    return user;
  }

  async uploadProfilePic(file: IFile) {
    return this.cloudService.uploadFile('E-Commerce', file);
  }
}
