import z from 'zod';
import { loginSchema } from '../authentication.validation.js';

export type loginDto = z.infer<typeof loginSchema>;
