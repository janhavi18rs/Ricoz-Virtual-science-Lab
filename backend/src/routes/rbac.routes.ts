import { Router } from 'express';
import { verifyRoleScope } from '../controllers/rbac.controller';
import { authenticate, authorizeRoles } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/student', authorizeRoles('student'), verifyRoleScope('student'));
router.get('/teacher', authorizeRoles('teacher'), verifyRoleScope('teacher'));
router.get(
  '/school-admin',
  authorizeRoles('school_admin'),
  verifyRoleScope('school_admin')
);
router.get(
  '/platform-admin',
  authorizeRoles('platform_admin'),
  verifyRoleScope('platform_admin')
);

export default router;
