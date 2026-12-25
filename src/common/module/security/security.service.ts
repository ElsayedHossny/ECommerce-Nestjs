import argon2 from 'argon2';
import bcrypt from 'bcrypt';

import crypto from 'node:crypto';

import { ConfigService } from '@nestjs/config';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SecurityService {
  private IV_LENGTH!: number;
  private ENCRYPTION_KEY!: Buffer;

  constructor(private configService: ConfigService) {
    this.IV_LENGTH = Number(
      this.configService.get<string>('IV_LENGTH') as string,
    );
    this.ENCRYPTION_KEY = Buffer.from(
      this.configService.get<string>('ENCRYPTION_KEY')!,
      'hex',
    );
  }

  // encryption - decryption
  encryptionSymmetric = (plaintext: string): string => {
    const iv = crypto.randomBytes(this.IV_LENGTH);

    const ciphertext = crypto.createCipheriv(
      'aes-256-cbc',
      this.ENCRYPTION_KEY,
      iv,
    );

    let encrypt = ciphertext.update(plaintext, 'utf-8', 'hex');
    encrypt += ciphertext.final('hex');

    return `${iv.toString('hex')}:${encrypt}`;
  };

  decryptionSymmetric = (IvCipher: string): string => {
    if (!IvCipher) {
      return '';
    }

    const [iv, chipertext] = IvCipher.split(':');
    const IvBuffer = Buffer.from(iv!, 'hex');

    const plaintext = crypto.createDecipheriv(
      'aes-256-cbc',
      this.ENCRYPTION_KEY,
      IvBuffer,
    );

    let decrypt = plaintext.update(chipertext!, 'hex', 'utf-8');
    decrypt += plaintext.final('utf-8');

    return decrypt;
  };

  // hashing argon2 - Bcrypt
  hash_argon2 = (plainText: string): Promise<string> => {
    return argon2.hash(plainText);
  };

  compareTwoHashs_argon2 = async (
    hash: string,
    plainText: string,
  ): Promise<boolean> => {
    return argon2.verify(hash, plainText);
  };

  hashBcrypt = (
    plainText: string | Buffer<ArrayBufferLike>,
    salt: string | number = 12,
  ): Promise<string> => {
    return bcrypt.hash(plainText, salt);
  };

  compareTwoHashsBcrypt = async (
    plainText: string | Buffer<ArrayBufferLike>,
    hash: string,
  ): Promise<boolean> => {
    return bcrypt.compare(plainText, hash);
  };
}
