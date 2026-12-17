import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { IUser } from '../../common/interface/user.interface.js';
import { LoginDTo, SignUpDto } from './Dto/authentication.dto.js';
import { UserRepository } from '../../common/repository/user.repository.js';
import { ProviderEnum } from '../../common/enum/user.enum.js';
import { SecurityService } from '../../common/module/security.service.js';

@Injectable()
export class AuthenticationService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly securityService: SecurityService,
  ) {}

  async signup({
    email,
    password,
    username,
    phone,
  }: SignUpDto): Promise<IUser> {
    const isExist = await this.userRepository.findOne({ filter: { email } });
    if (isExist) {
      throw new ConflictException('Email is Exist ');
    }
    const user = await this.userRepository.create({
      data: {
        email,
        password,
        phone,
        username,
      },
    });
    return user.toJSON();
  }

  async login({ email, password }: LoginDTo): Promise<IUser> {
    const account = await this.userRepository.findOne({
      filter: {
        email,
        provider: ProviderEnum.SYSTEM,
        // confirmEmail: { $exists: true }
      },
    });
    if (!account) {
      throw new NotFoundException(
        "Account doesn't exist! OR Email is not confirmed!",
      );
    }

    const isPasswordCorrect = await this.securityService.compareTwoHashsBcrypt(
      password,
      account.password,
    );
    if (!isPasswordCorrect) {
      throw new UnauthorizedException('Password Is Not Match');
    }

    return account.toJSON();
  }
}
