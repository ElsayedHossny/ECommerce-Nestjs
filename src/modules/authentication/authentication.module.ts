import { Module } from '@nestjs/common';
import { AuthenticationService } from './authentication.service.js';
import { AuthenticationController } from './authentication.controller.js';
import { UserModel } from '../../model/user.model.js';
import { UserRepository } from '../../common/repository/user.repository.js';
import { SecurityModule } from '../../common/module/security.module.js';

@Module({
  imports: [UserModel, SecurityModule],
  exports: [AuthenticationService],
  controllers: [AuthenticationController],
  providers: [AuthenticationService, UserRepository],
})
export class authModule {}
