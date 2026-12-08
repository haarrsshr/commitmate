import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { createAiController } from '../controllers/ai.controller.js';
import { createRequireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { parseTextSchema } from '../validators/ai.validator.js';

export function createAiRouter(env, options = {}) {
  const router = Router();
  const controller = createAiController(env, options);
  const requireAuth = createRequireAuth(env);

  const aiRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: env.NODE_ENV === 'test' ? 1000 : 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      status: 'error',
      message: 'Too many AI parsing requests. Please try again shortly.',
    },
  });

  router.use(requireAuth, aiRateLimiter);
  router.post('/parse', validate(parseTextSchema), controller.parseText);

  return router;
}
