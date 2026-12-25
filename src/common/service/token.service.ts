import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import { UserRepository } from '../repository/user.repository.js';
import { CacheService } from './cache.service.js';
import jwt, { JwtPayload, Secret, SignOptions } from 'jsonwebtoken';
import { ConfigService } from '@nestjs/config';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { HUser } from '../../model/user.model.js';
import { toObjectId } from '../util/objectid.js';
import { RoleEnum } from '../enum/user.enum.js';
import { TokenTypeEnum } from '../enum/security.enum.js';
import { SecurityService } from '../module/security/security.service.js';
import { JwtService } from '@nestjs/jwt';

type UserIdType = mongoose.Types.ObjectId | string;
export type JwtPayloadType = JwtPayload & {
  sub: string;
  aud: number[];
  jti: string;
  iat: number;
};

@Injectable()
export class TokenService {
  private readonly USER_ACCESS_TOKEN_SECRET!: string;
  private readonly USER_REFRESH_TOKEN_SECRET!: string;

  private readonly USER_ACCESS_TOKEN_EXPIRES_IN!: number;
  private readonly USER_REFRESH_TOKEN_EXPIRES_IN!: number;

  private readonly ADMIN_ACCESS_TOKEN_SECRET!: string;
  private readonly ADMIN_REFRESH_TOKEN_SECRET!: string;

  constructor(
    private readonly userRepository: UserRepository,
    private readonly cacheService: CacheService,
    private readonly configService: ConfigService,
    private readonly securityService: SecurityService,
    private readonly jwtService: JwtService,
  ) {
    this.ADMIN_ACCESS_TOKEN_SECRET = this.configService.get<string>(
      'ADMIN_ACCESS_TOKEN_SECRET',
    ) as string;
    this.ADMIN_REFRESH_TOKEN_SECRET = this.configService.get<string>(
      'ADMIN_REFRESH_TOKEN_SECRET',
    ) as string;
    this.USER_REFRESH_TOKEN_SECRET = this.configService.get<string>(
      'USER_REFRESH_TOKEN_SECRET',
    ) as string;
    this.USER_ACCESS_TOKEN_SECRET = this.configService.get<string>(
      'USER_ACCESS_TOKEN_SECRET',
    ) as string;
    this.USER_ACCESS_TOKEN_EXPIRES_IN = Number(
      this.configService.get<string>('USER_ACCESS_TOKEN_EXPIRES_IN'),
    );
    this.USER_REFRESH_TOKEN_EXPIRES_IN = Number(
      this.configService.get<string>('USER_REFRESH_TOKEN_EXPIRES_IN'),
    );
  }

  userBaseKey({ userId }: { userId: UserIdType }): string {
    // User::65f123abc456
    return `User::${userId.toString()}`;
  }

  userBaseRevokeTokenKey({ userId }: { userId: UserIdType }): string {
    // User::65f123abc456::Revoke_Token
    return `${this.userBaseKey({ userId })}::Revoke_Token`;
  }

  userRevokeTokenKey({
    userId,
    jti,
  }: {
    userId: UserIdType;
    jti: string;
  }): string {
    // User::65f123abc456::Revoke_Token::550e8400-e29b-41d4-a716-446655440000
    return `${this.userBaseRevokeTokenKey({ userId })}::${jti}`;
  }

  async createToken({
    payload,
    options,
    secret = this.USER_ACCESS_TOKEN_SECRET,
  }: {
    payload: string | Buffer | object;
    options?: SignOptions;
    secret: Secret;
  }): Promise<string> {
    return this.jwtService.signAsync(payload as JwtPayload, {
      secret,
      ...options,
    });
  }

  async verifyToken({
    token = '',
    secret = this.USER_ACCESS_TOKEN_SECRET,
  }: {
    token: string;
    secret: Secret;
  }): Promise<JwtPayloadType> {
    return this.jwtService.verifyAsync(token, { secret });
  }

  async getTokenSignatures({
    role = RoleEnum.USER,
  }: {
    role: RoleEnum;
  }): Promise<{ accessSignature: string; refreshSignature: string }> {
    let signatures: { accessSignature: string; refreshSignature: string };
    switch (role) {
      case RoleEnum.ADMIN:
        signatures = {
          accessSignature: this.ADMIN_ACCESS_TOKEN_SECRET,
          refreshSignature: this.ADMIN_REFRESH_TOKEN_SECRET,
        };
        break;
      default:
        signatures = {
          accessSignature: this.USER_ACCESS_TOKEN_SECRET,
          refreshSignature: this.USER_REFRESH_TOKEN_SECRET,
        };
        break;
    }
    return signatures;
  }

  async getSignature({
    tokenType = TokenTypeEnum.ACCESS,
    role = RoleEnum.USER,
  }: {
    tokenType: TokenTypeEnum;
    role?: RoleEnum;
  }): Promise<string> {
    const signatures = await this.getTokenSignatures({ role });
    return tokenType == TokenTypeEnum.ACCESS
      ? signatures.accessSignature
      : signatures.refreshSignature;
  }

  async decodeToken({
    authorization = '',
    tokenType = TokenTypeEnum.ACCESS,
  }: {
    authorization: string;
    tokenType?: TokenTypeEnum;
  }): Promise<{ user: HUser; payload: JwtPayloadType }> {
    const decoded = jwt.decode(authorization) as JwtPayloadType;

    // console.log(decoded);

    const payload = await this.verifyToken({
      token: authorization,
      secret: await this.getSignature({
        tokenType,
        role: decoded.aud[0] as unknown as RoleEnum,
      }),
    });

    if (!payload?.sub) {
      throw new BadRequestException('Missing token payload');
    }

    if (
      await this.cacheService.exist({
        key: this.userRevokeTokenKey({ userId: payload.sub, jti: payload.jti }),
      })
    ) {
      throw new UnauthorizedException('Expired login credentials');
    }
    const user = await this.userRepository.findById({
      id: toObjectId(payload.sub),
    });
    if (!user) {
      throw new NotFoundException('Invalid user');
    }
    if ((user.changeCredentialsTime?.getTime() ?? 0) > payload.iat * 1000) {
      throw new UnauthorizedException('Invalid login credentials');
    }

    return { user, payload };
  }

  async createLoginCredentials({
    user,
    issuer,
  }: {
    user: HUser;
    issuer: string;
  }): Promise<{ access_token: string; refresh_token: string }> {
    const { accessSignature, refreshSignature } = await this.getTokenSignatures(
      { role: user.role },
    );
    const jwtid = randomUUID();
    const access_token = await this.createToken({
      payload: {},
      secret: accessSignature,
      options: {
        subject: user.id,
        issuer,
        audience: [user.role as unknown as string],
        expiresIn: this.USER_ACCESS_TOKEN_EXPIRES_IN,
        jwtid,
      },
    });

    const refresh_token = await this.createToken({
      payload: {},
      secret: refreshSignature,
      options: {
        subject: user.id,
        issuer,
        audience: [user.role as unknown as string],
        expiresIn: this.USER_REFRESH_TOKEN_EXPIRES_IN,
        jwtid,
      },
    });
    return { access_token, refresh_token };
  }

  async createRevokeToken({ payload }: { payload: JwtPayloadType }) {
    const consumedTime = Math.ceil(Date.now() / 1000 - payload.iat);
    const refreshExpiresIn = payload.iat + this.USER_REFRESH_TOKEN_EXPIRES_IN;
    const ttl = refreshExpiresIn - consumedTime;
    await this.cacheService.set({
      key: this.userRevokeTokenKey({ userId: payload.sub, jti: payload.jti }),
      value: payload.jti,
      ttl,
    });
    return;
  }

  async basicAuth({ email, password }: { email: string; password: string }) {
    const account = await this.userRepository.findOne({ filter: { email } });
    if (!account) throw new NotFoundException('Invalid login data');

    const match = await this.securityService.compareTwoHashsBcrypt(
      password,
      account.password,
    );

    if (!match) throw new NotFoundException('Invalid login data');

    return account;
  }
}
