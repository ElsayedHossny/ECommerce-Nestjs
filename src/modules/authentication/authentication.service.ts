import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { IUser } from '../../common/interface/user.interface.js';
import {
  ConfirmEmailDto,
  forgotPasswordRequest,
  LoginDTo,
  ResendConfirmEmailDto,
  ResetPasswordDTo,
  SignUpDto,
} from './Dto/authentication.dto.js';
import { UserRepository } from '../../common/repository/user.repository.js';
import { SecurityService } from '../../common/module/security.service.js';
import { CacheService } from '../../common/service/cache.service.js';
import { EmailService } from '../../common/service/email.service.js';
import { EmailSubjectEnum } from '../../common/enum/email.enum.js';
import { createOtp } from '../../common/util/otp.js';
import { emailEvent } from '../../common/event/email.event.js';
import { ProviderEnum } from '../../common/enum/user.enum.js';
import { HUser } from '../../model/user.model.js';

@Injectable()
export class AuthenticationService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly securityService: SecurityService,
    private readonly cacheService: CacheService,
    private readonly emailService: EmailService,
  ) {}

  async sendEmailOtp({
    email,
    subject,
    data,
    expiresIn = 300,
    maxTrials = 3,
    blockInSeconds = 600,
  }: {
    email: string;
    subject: EmailSubjectEnum;
    data: any;
    expiresIn?: number;
    maxTrials?: number;
    blockInSeconds?: number;
  }) {
    const existOTP_ttl = await this.cacheService.ttl({
      key: this.emailService.UserEmailKey({ email, subject }),
    });

    if (existOTP_ttl > 0) {
      throw new ConflictException(
        `OTP is still valid. Please try again in ${existOTP_ttl} seconds!`,
      );
    }
    const oldTrials =
      (await this.cacheService.get({
        key: this.emailService.UserEmailTrialsKey({ email, subject }),
      })) ?? 0;

    if (oldTrials >= maxTrials) {
      throw new BadRequestException('Max OTP trials has been reached!');
    }

    // ValidateReceiveEmailisExistorDummy : (abstractapi)

    // const validation = await emailService.validateEmail(email);
    // if (
    //   validation.email_deliverability.status === "undeliverable" &&
    //   validation.email_deliverability.status_detail === "invalid_mailbox"
    // ) {
    //   throw new BadRequestException("Invalid email address");
    // }

    const otp = createOtp();
    await this.cacheService.set({
      key: this.emailService.UserEmailKey({ email, subject }),
      value: await this.securityService.hashBcrypt(otp, 10),
      ttl: expiresIn,
    });

    const currentTrials = await this.cacheService.incrBy({
      key: this.emailService.UserEmailTrialsKey({ email, subject }),
      value: 1,
    });
    if (currentTrials == 3) {
      await this.cacheService.expire({
        key: this.emailService.UserEmailTrialsKey({ email, subject }),
        ttl: blockInSeconds,
      });
    }
    emailEvent.emit('sendEmail', () => {
      this.emailService.sendEmail({
        to: [email],
        subject,
        html: this.emailService.verifyEmailTemplate({
          subject,
          title: subject,
          username: data.username,
          code: otp,
        }),
      });
    });
  }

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
    await this.sendEmailOtp({
      email,
      subject: EmailSubjectEnum.CONFIRM_EMAIL,
      data: { username },
    });

    return user.toJSON();
  }

  async login({ email, password }: LoginDTo): Promise<IUser> {
    const account = await this.userRepository.findOne({
      filter: {
        email,
        provider: ProviderEnum.SYSTEM,
        confirmEmail: { $exists: true },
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

  async confirmEmail({ otp, email }: ConfirmEmailDto): Promise<void> {
    const account = await this.userRepository.findOne({
      filter: {
        email,
        provider: ProviderEnum.SYSTEM,
      },
    });

    if (!account)
      throw new NotFoundException(
        "Account doesn't exist! OR Email already confirmed",
      );

    const hashOtp = await this.cacheService.get({
      key: this.emailService.UserEmailKey({
        email,
        subject: EmailSubjectEnum.CONFIRM_EMAIL,
      }),
    });
    if (
      !hashOtp ||
      !(await this.securityService.compareTwoHashsBcrypt(otp, hashOtp))
    ) {
      throw new ConflictException('Invalid OTP');
    }

    account.confirmEmail = new Date() as unknown as string;
    await account.save();

    // await del({ key: UserEmailKey({ email, subject: EmailSubjectEnum.CONFIRM_EMAIL }) })
    await this.cacheService.del({
      key: await this.cacheService.keys({
        prefix: this.emailService.UserEmailKey({
          email,
          subject: EmailSubjectEnum.CONFIRM_EMAIL,
        }),
      }),
    });

    // return account;
  }

  async resendConfirmEmail({ email }: ResendConfirmEmailDto): Promise<void> {
    const account = await this.userRepository.findOne({
      filter: {
        email,
        provider: ProviderEnum.SYSTEM,
        confirmEmail: { $exists: false },
      },
    });

    if (!account)
      throw new NotFoundException(
        "Account doesn't exist! OR Email already confirmed",
      );
    await this.sendEmailOtp({
      email,
      subject: EmailSubjectEnum.CONFIRM_EMAIL,
      data: { username: account.username },
    });
    return;
  }

  async forgotPasswordRequest({ email }: forgotPasswordRequest): Promise<void> {
    const account = await this.userRepository.findOne({
      filter: {
        email,
        provider: ProviderEnum.SYSTEM,
        confirmEmail: { $exists: true },
      },
    });

    if (!account)
      throw new NotFoundException('Unable to send forget password request!');
    await this.sendEmailOtp({
      email,
      subject: EmailSubjectEnum.FORGOT_PASSWORD,
      data: { username: account.username },
    });
    return;
  }

  async confirmForgotPassword({
    otp,
    email,
  }: {
    otp: string;
    email: string;
  }): Promise<HUser> {
    const account = await this.userRepository.findOne({
      filter: {
        email,
        provider: ProviderEnum.SYSTEM,
        confirmEmail: { $exists: true },
      },
    });
    console.log(typeof email);

    if (!account)
      throw new NotFoundException(
        "Account doesn't exist! OR Email already confirmed",
      );
    const hashOtp = await this.cacheService.get({
      key: this.emailService.UserEmailKey({
        email,
        subject: EmailSubjectEnum.FORGOT_PASSWORD,
      }),
    });
    if (
      !hashOtp ||
      !(await this.securityService.compareTwoHashsBcrypt(otp, hashOtp))
    ) {
      throw new ConflictException('Invalid OTP for resseting password');
    }
    return account;
  }

  async resetPassword({
    otp,
    email,
    password,
  }: ResetPasswordDTo): Promise<void> {
    const account = await this.confirmForgotPassword({ otp, email });
    // account.password = await this.securityService.hashBcrypt(password);
    account.password = password;
    account.changeCredentialsTime = new Date();
    await account.save();

    const result = await Promise.all([
      // this.cacheService.keys({ prefix: userBaseRevokeTokenKey({ userId: account._id }) }),
      this.cacheService.keys({
        prefix: this.emailService.UserEmailKey({
          email,
          subject: EmailSubjectEnum.FORGOT_PASSWORD,
        }),
      }),
    ]);

    await this.cacheService.del({ key: [...result[0]] });
  }
}
