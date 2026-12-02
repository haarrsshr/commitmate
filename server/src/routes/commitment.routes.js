import { Router } from 'express';
import { createCommitmentController } from '../controllers/commitment.controller.js';
import { createRequireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  commitmentIdParamSchema,
  createCommitmentSchema,
  listCommitmentsSchema,
  updateCommitmentSchema,
} from '../validators/commitment.validator.js';

export function createCommitmentRouter(env) {
  const router = Router();
  const controller = createCommitmentController();
  const requireAuth = createRequireAuth(env);

  router.use(requireAuth);

  router.get('/', validate(listCommitmentsSchema), controller.list);
  router.get('/:id', validate(commitmentIdParamSchema), controller.getById);
  router.post('/', validate(createCommitmentSchema), controller.create);
  router.patch('/:id', validate(updateCommitmentSchema), controller.update);
  router.delete('/:id', validate(commitmentIdParamSchema), controller.remove);

  return router;
}
