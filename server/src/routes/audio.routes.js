import express, { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { createAudioController } from '../controllers/audio.controller.js';
import { createRequireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { parseAudioSchema } from '../validators/audio.validator.js';

export function createAudioRouter(env, options = {}) {
  const router = Router();
  const controller = createAudioController(env, options);
  const requireAuth = createRequireAuth(env);

  const audioRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: env.NODE_ENV === 'test' ? 1000 : 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      status: 'error',
      message: 'Too many voice requests. Please try again shortly.',
    },
  });

  router.use(requireAuth, audioRateLimiter);
  router.post(
    '/parse',
    express.json({ limit: '8mb' }),
    validate(parseAudioSchema),
    controller.parseAudio
  );

  return router;
}
