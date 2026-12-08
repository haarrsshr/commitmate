import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const parseTextSchema = z.object({
  body: z.object({
    text: z
      .string({ required_error: 'Text input is required' })
      .trim()
      .min(2, 'Please enter at least 2 characters')
      .max(1000, 'Input cannot exceed 1000 characters'),
    conversationId: z.string().regex(objectIdRegex, 'Invalid conversation ID').optional(),
  }),
});
