import { Router } from 'express';
import { createReminderController } from '../controllers/reminder.controller.js';
import { createRequireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { commitmentIdParamSchema } from '../validators/commitment.validator.js';

export function createReminderRouter(env) {
  const router = Router();
  const controller = createReminderController();
  const requireAuth = createRequireAuth(env);

  router.use(requireAuth);
  router.get('/', controller.list);
  router.delete('/:id', validate(commitmentIdParamSchema), controller.cancel);

  return router;
}
