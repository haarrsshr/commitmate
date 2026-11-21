import { z } from 'zod';

const passwordSchema = z
  .string({ required_error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters long')
  .max(72, 'Password cannot exceed 72 characters')
  .refine(
    (val) => Buffer.byteLength(val, 'utf8') <= 72,
    'Password cannot exceed 72 bytes'
  );

export const registerSchema = z.object({
  body: z.object({
    name: z
      .string({ required_error: 'Name is required' })
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(80, 'Name cannot exceed 80 characters'),
    email: z
      .string({ required_error: 'Email is required' })
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address'),
    password: passwordSchema,
    timezone: z.string().trim().min(1).max(64).optional(),
    preferredLanguage: z.enum(['english', 'hindi', 'hinglish']).optional(),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z
      .string({ required_error: 'Email is required' })
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address'),
    password: z
      .string({ required_error: 'Password is required' })
      .min(1, 'Password is required')
      .refine(
        (val) => Buffer.byteLength(val, 'utf8') <= 72,
        'Invalid email or password'
      ),
  }),
});
