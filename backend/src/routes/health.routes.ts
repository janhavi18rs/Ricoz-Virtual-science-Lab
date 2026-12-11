import { Router } from 'express';
import { getHealth, postValidationSample } from '../controllers/health.controller';
import { validateRequest } from '../middleware/validateRequest';
import {
  healthQuerySchema,
  healthValidationSampleSchema,
} from '../validators/health.validator';

const router = Router();

router.get('/', validateRequest({ query: healthQuerySchema }), getHealth);
router.post(
  '/validate',
  validateRequest({ body: healthValidationSampleSchema }),
  postValidationSample
);

export default router;
