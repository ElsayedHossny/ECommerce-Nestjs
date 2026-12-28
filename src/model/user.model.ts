import {
  MongooseModule,
  Prop,
  Schema,
  SchemaFactory,
  Virtual,
} from '@nestjs/mongoose';
import { IUser } from '../common/interface/user.interface.js';

import { HydratedDocument } from 'mongoose';
import { SecurityModule } from '../common/module/security/security.module.js';
import { SecurityService } from '../common/module/security/security.service.js';
import {
  GenderEnum,
  ProviderEnum,
  RoleEnum,
  UserStatusEnum,
} from '../common/enum/user.enum.js';
import { LanguageEnum } from '../common/enum/security.enum.js';

export type HUser = HydratedDocument<IUser>;

@Schema({
  timestamps: true,
  strictQuery: true,
  autoIndex: true,
  toObject: { virtuals: true },
  toJSON: { virtuals: true },
})
export class User implements IUser {
  @Prop({
    type: String,
    required: true,
    minLength: 2,
    maxLength: 25,
  })
  firstName: string;

  @Prop({
    type: String,
    required: true,
    minLength: 2,
    maxLength: 25,
  })
  lastName: string;

  @Virtual({
    get: function (this: IUser) {
      return `${this.firstName} ${this.lastName}`;
    },
    set: function (this: IUser, value: string) {
      const [firstName, lastName] = value?.split(' ') || [];
      if (firstName) this.firstName = firstName;
      if (lastName) this.lastName = lastName;
    },
  })
  username?: string;

  @Prop({
    type: String,
    required: true,
    unique: true,
  })
  email: string;

  @Prop({
    type: String,
    required: function (this: IUser) {
      return this.provider == ProviderEnum.SYSTEM;
    },
  })
  password: string;

  @Prop({
    type: Number,
    default: GenderEnum.MALE,
    enum: GenderEnum,
  })
  gender: GenderEnum;

  @Prop({
    type: Number,
    default: RoleEnum.USER,
    enum: RoleEnum,
  })
  role: RoleEnum;

  @Prop({
    type: Number,
    enum: LanguageEnum,
  })
  lang: LanguageEnum;

  @Prop({
    type: Number,
    default: ProviderEnum.SYSTEM,
    enum: ProviderEnum,
  })
  provider: ProviderEnum;

  @Prop({
    type: Number,
    default: UserStatusEnum.ACTIVE,
    enum: UserStatusEnum,
  })
  status: UserStatusEnum;

  @Prop({ type: Date })
  changeStatusAt: Date;

  @Prop({ type: String })
  phone?: string | undefined;

  @Prop({ type: Date })
  DOB?: Date | undefined;

  @Prop({ type: String })
  confirmEmail?: string | undefined;

  @Prop({ type: String })
  image?: string;

  @Prop({ type: Date })
  changeCredentialsTime: Date;
}

const UserSchema = SchemaFactory.createForClass(User);

// to get mongoose Schema to can user It
// export const UserModel = MongooseModule.forFeature([
//   { name: User.name, schema: UserSchema },
// ]);
export const UserModel = MongooseModule.forFeatureAsync([
  {
    name: User.name,
    imports: [SecurityModule],
    inject: [SecurityService],
    useFactory: (securityService: SecurityService) => {
      const schema = UserSchema;

      // Document Hook
      schema.pre('save', async function () {
        const isPasswordModified = this.isModified('password');
        const isPhoneModified = this.isModified('phone');

        if (isPasswordModified)
          this.password = await securityService.hashBcrypt(this.password);
        if (isPhoneModified && this.phone !== undefined)
          this.phone = securityService.encryptionSymmetric(this.phone);
      });
      // Query Hook
      schema.post(['findOne', 'find'], function (result) {
        if (result) {
          if (!Array.isArray(result)) {
            if (result.phone) {
              result.phone = securityService.decryptionSymmetric(result.phone);
            }
          } else {
            result.forEach((doc) => {
              if (doc.phone) {
                doc.phone = securityService.decryptionSymmetric(doc.phone);
              }
            });
          }
        }
      });

      return schema;
    },
  },
]);
