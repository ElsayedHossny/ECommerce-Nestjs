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
import { SecurityService } from '../../common/module/security/security.service.js';
import { CacheService } from '../../common/service/cache.service.js';
import { EmailService } from '../../common/service/email.service.js';
import { EmailSubjectEnum } from '../../common/enum/email.enum.js';
import { createOtp } from '../../common/util/otp.js';
import { emailEvent } from '../../common/event/email.event.js';
import { ProviderEnum } from '../../common/enum/user.enum.js';
import { HUser } from '../../model/user.model.js';
import {
  ILoginResponse,
  ISignupGmailRespone,
} from './entities/authentication.entities.js';
import { TokenService } from '../../common/service/token.service.js';
import { OAuth2Client, TokenPayload } from 'google-auth-library';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthenticationService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly securityService: SecurityService,
    private readonly cacheService: CacheService,
    private readonly emailService: EmailService,
    private readonly tokenService: TokenService,
    private readonly configService: ConfigService,
    private client: OAuth2Client,
  ) {}

  async verifyGoogleAccount(idToken: string): Promise<TokenPayload> {
    const ticket = await this.client.verifyIdToken({
      idToken,
      audience: this.configService.get<string>('WEB_GOOGLE_CLIENT_ID'),
    });

    const payload = ticket.getPayload();

    if (!payload?.email_verified) {
      throw new BadRequestException('Email is not verified!');
    }
    return payload;
  }

  async signupWithGmail(
    { idToken }: { idToken: string },
    issuer: string,
  ): Promise<ISignupGmailRespone> {
    const { name, email, picture } = await this.verifyGoogleAccount(idToken);

    const existAccount = await this.userRepository.findOne({
      filter: { email: email as string },
    });
    // chech to work with login
    if (existAccount) {
      if (existAccount.provider != ProviderEnum.GOOGLE) {
        throw new ConflictException('Invalid account provider');
      }
      return {
        status: 200,
        data: await this.tokenService.createLoginCredentials({
          user: existAccount,
          issuer,
        }),
      };
    }
    const user = await this.userRepository.createOne({
      data: {
        email,
        username: name,
        image: picture,
        confirmEmail: new Date(),
        provider: ProviderEnum.GOOGLE,
      },
    });
    return {
      status: 201,
      data: await this.tokenService.createLoginCredentials({ user, issuer }),
    };
  }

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

  async login(
    { email, password }: LoginDTo,
    issuer: string,
  ): Promise<ILoginResponse> {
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

    /*make (phonedecryption & hashPassword) in Hook */
    return await this.tokenService.createLoginCredentials({
      user: account,
      issuer,
    });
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
