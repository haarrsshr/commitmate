import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const commitmentTypeEnum = z.enum(['task', 'meeting', 'appointment', 'event']);
const commitmentStatusEnum = z.enum(['pending', 'completed', 'cancelled']);
const commitmentSourceEnum = z.enum(['manual', 'text', 'voice']);
const commitmentLanguageEnum = z.enum(['english', 'hindi', 'hinglish', 'unknown']);

const optionalDateSchema = z
  .union([z.string().datetime({ offset: true }), z.string().datetime({ local: true }), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null) return null;
    return new Date(val);
  });

export const commitmentIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid commitment ID'),
  }),
});

export const listCommitmentsSchema = z.object({
  query: z.object({
    status: z.enum(['all', 'pending', 'completed', 'cancelled']).optional().default('all'),
    type: z.enum(['all', 'task', 'meeting', 'appointment', 'event']).optional().default('all'),
    search: z.string().trim().max(100).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  }),
});

export const createCommitmentSchema = z.object({
  body: z
    .object({
      title: z
        .string({ required_error: 'Title is required' })
        .trim()
        .min(1, 'Title is required')
        .max(200, 'Title cannot exceed 200 characters'),
      description: z
        .string()
        .trim()
        .max(2000, 'Description cannot exceed 2000 characters')
        .optional()
        .default(''),
      type: commitmentTypeEnum.optional().default('task'),
      status: commitmentStatusEnum.optional().default('pending'),
      startAt: optionalDateSchema,
      endAt: optionalDateSchema,
      timezone: z.string().trim().min(1).max(64).optional(),
      source: commitmentSourceEnum.optional().default('manual'),
      originalLanguage: commitmentLanguageEnum.optional().default('unknown'),
      reminderMinutes: z.number().int().min(0).max(10080).nullable().optional(),
    })
    .refine(
      (data) => {
        if (data.startAt && data.endAt) {
          return data.endAt >= data.startAt;
        }
        return true;
      },
      {
        message: 'End time must be after start time',
        path: ['endAt'],
      }
    ),
});

export const updateCommitmentSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid commitment ID'),
  }),
  body: z
    .object({
      title: z
        .string()
        .trim()
        .min(1, 'Title cannot be empty')
        .max(200, 'Title cannot exceed 200 characters')
        .optional(),
      description: z
        .string()
        .trim()
        .max(2000, 'Description cannot exceed 2000 characters')
        .optional(),
      type: commitmentTypeEnum.optional(),
      status: commitmentStatusEnum.optional(),
      startAt: optionalDateSchema,
      endAt: optionalDateSchema,
      timezone: z.string().trim().min(1).max(64).optional(),
      reminderMinutes: z.number().int().min(0).max(10080).nullable().optional(),
      markedOverdueAt: optionalDateSchema,
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
});
