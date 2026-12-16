import z from 'zod';
import { loginSchema } from '../authentication.validation.js';

export type loginZodDto = z.infer<typeof loginSchema>;
