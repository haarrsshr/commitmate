import { z } from 'zod';

export const parseAudioSchema = z.object({
  body: z.object({
    audioBase64: z
      .string({ required_error: 'Audio data is required' })
      .min(16, 'Audio recording is too short')
      .max(8_000_000, 'Audio recording exceeds maximum allowed size'),
    mimeType: z
      .string({ required_error: 'Audio MIME type is required' })
      .trim()
      .min(3)
      .max(100),
  }),
});
