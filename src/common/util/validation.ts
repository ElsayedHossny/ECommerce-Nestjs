import { z } from 'zod';
import { LanguageEnum } from '../enum/security.enum.js';
import { GenderEnum } from '../enum/user.enum.js';
import mongoose from 'mongoose';

const validationMessage = {
  username: {
    ar: 'عفوا لا يمكن قبول اسم مستخدم اقل من حرفين',
    en: 'MINIMUM USERNAME LENGTH IS 2 CHAR',
  },
};

// const getValidationMessage = (lang, code) => {
//     return lang == LanguageEnum.EN ? validationMessage[code].en : validationMessage[code].ar
// }

const matchFields = ({
  original,
  copy,
  data,
  ctx,
  lang,
}: {
  original: string;
  copy: string;
  data: any;
  ctx: z.RefinementCtx;
  lang?: LanguageEnum;
}) => {
  if (data[original] != data[copy]) {
    ctx.addIssue({
      code: 'custom',
      path: [copy],
      message:
        lang == LanguageEnum.EN
          ? `${original} doesn't match ${copy}`
          : `${original} لا يتطابق مع ${copy}`,
    });
  }
};

export const generalValidationFields = {
  email: (lang: LanguageEnum) => z.email({ message: 'INVALID EMAIL FORMAT' }),
  otp: (lang: LanguageEnum) => z.string().regex(/^\d{6}$/),
  password: (lang: LanguageEnum) =>
    z
      .string()
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()-_]).{8,16}$/)
      .min(8)
      .max(16),
  username: (lang: LanguageEnum) =>
    z
      .string()
      .min(2, {
        message:
          lang == LanguageEnum.EN
            ? validationMessage.username.en
            : validationMessage.username.ar,
      })
      .max(51),
  phone: (lang: LanguageEnum) => z.e164(),
  firstName: (lang: LanguageEnum) =>
    z.string().min(2, 'First name must be at least 2 characters'),
  lastName: (lang: LanguageEnum) =>
    z.string().min(2, 'Last name must be at least 2 characters'),
  gender: (lang: LanguageEnum) => z.enum(GenderEnum),
  id: (lang: LanguageEnum) =>
    z.string().refine(
      (data) => {
        return mongoose.Types.ObjectId.isValid(data);
      },
      { message: 'invalid ID format!!' },
    ),
  DOB: (lang: LanguageEnum) => z.coerce.date(),
  image: (lang: LanguageEnum) => z.url(),
  file: (lang: LanguageEnum) =>
    z.strictObject({
      fieldname: z.string(),
      originalname: z.string(),
      encoding: z.string(),
      mimetype: z.string(),
      buffer: z.instanceof(Buffer),
      size: z.number(),
      path: z.string(),
    }),
  matchFields,
};
