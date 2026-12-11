import { Router } from 'express';
import {
  exportReports,
  getDashboard,
  getReports,
  getSchoolSettings,
  getUserClasses,
  patchSchoolSettings,
  putUserClasses,
} from '../controllers/schoolAdmin.controller';
import { authenticate, authorizeRoles } from '../middleware/auth';
import { validateRequest } from '../middleware/validateRequest';
import { idParamSchema } from '../validators/common.validator';
import {
  assignUserClassesSchema,
  schoolReportsQuerySchema,
  updateSchoolSettingsSchema,
} from '../validators/schoolAdmin.validator';

const router = Router();

router.use(authenticate);
router.use(authorizeRoles('school_admin'));

router.get('/dashboard', getDashboard);
router.get('/reports', validateRequest({ query: schoolReportsQuerySchema }), getReports);
router.get(
  '/reports/export',
  validateRequest({ query: schoolReportsQuerySchema }),
  exportReports
);
router.get('/settings', getSchoolSettings);
router.patch(
  '/settings',
  validateRequest({ body: updateSchoolSettingsSchema }),
  patchSchoolSettings
);
router.get(
  '/users/:id/classes',
  validateRequest({ params: idParamSchema }),
  getUserClasses
);
router.put(
  '/users/:id/classes',
  validateRequest({ params: idParamSchema, body: assignUserClassesSchema }),
  putUserClasses
);

export default router;
