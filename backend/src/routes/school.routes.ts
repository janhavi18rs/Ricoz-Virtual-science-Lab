import { Router } from 'express';
import {
  getSchool,
  getSchoolDetails,
  getSchools,
  patchSchool,
  patchSchoolStatus,
  postSchool,
} from '../controllers/school.controller';
import { authenticate, authorizeRoles } from '../middleware/auth';
import { validateRequest } from '../middleware/validateRequest';
import { idParamSchema } from '../validators/common.validator';
import {
  createSchoolSchema,
  listSchoolsQuerySchema,
  updateSchoolSchema,
  updateSchoolStatusSchema,
} from '../validators/school.validator';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  authorizeRoles('platform_admin'),
  validateRequest({ query: listSchoolsQuerySchema }),
  getSchools
);
router.post(
  '/',
  authorizeRoles('platform_admin'),
  validateRequest({ body: createSchoolSchema }),
  postSchool
);
router.get(
  '/:id',
  authorizeRoles('platform_admin', 'school_admin'),
  validateRequest({ params: idParamSchema }),
  getSchool
);
router.get(
  '/:id/details',
  authorizeRoles('platform_admin', 'school_admin'),
  validateRequest({ params: idParamSchema }),
  getSchoolDetails
);
router.patch(
  '/:id',
  authorizeRoles('platform_admin'),
  validateRequest({ params: idParamSchema, body: updateSchoolSchema }),
  patchSchool
);
router.patch(
  '/:id/status',
  authorizeRoles('platform_admin'),
  validateRequest({ params: idParamSchema, body: updateSchoolStatusSchema }),
  patchSchoolStatus
);

export default router;
