import { Router } from 'express';
import {
  deleteExperiment,
  getExperiment,
  getExperiments,
  patchExperiment,
  patchExperimentReview,
  patchExperimentStatus,
  postExperiment,
} from '../controllers/experiment.controller';
import { authenticate, authorizeRoles } from '../middleware/auth';
import { validateRequest } from '../middleware/validateRequest';
import { idParamSchema } from '../validators/common.validator';
import {
  createExperimentSchema,
  listExperimentsQuerySchema,
  reviewExperimentSchema,
  updateExperimentSchema,
  updateExperimentStatusSchema,
} from '../validators/experiment.validator';

const router = Router();

router.use(authenticate);

router.get('/', validateRequest({ query: listExperimentsQuerySchema }), getExperiments);
router.get('/:id', validateRequest({ params: idParamSchema }), getExperiment);

router.post(
  '/',
  authorizeRoles('platform_admin'),
  validateRequest({ body: createExperimentSchema }),
  postExperiment
);
router.patch(
  '/:id',
  authorizeRoles('platform_admin'),
  validateRequest({ params: idParamSchema, body: updateExperimentSchema }),
  patchExperiment
);
router.patch(
  '/:id/review',
  authorizeRoles('platform_admin'),
  validateRequest({ params: idParamSchema, body: reviewExperimentSchema }),
  patchExperimentReview
);
router.patch(
  '/:id/status',
  authorizeRoles('platform_admin'),
  validateRequest({ params: idParamSchema, body: updateExperimentStatusSchema }),
  patchExperimentStatus
);
router.delete(
  '/:id',
  authorizeRoles('platform_admin'),
  validateRequest({ params: idParamSchema }),
  deleteExperiment
);

export default router;
