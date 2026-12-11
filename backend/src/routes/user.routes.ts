import { Router } from 'express';
import {
  getUser,
  getUsers,
  patchOwnProfile,
  patchUser,
  patchUserStatus,
  postUser,
} from '../controllers/user.controller';
import { authenticate, authorizeRoles } from '../middleware/auth';
import { validateRequest } from '../middleware/validateRequest';
import { idParamSchema } from '../validators/common.validator';
import {
  createUserSchema,
  listUsersQuerySchema,
  updateOwnProfileSchema,
  updateUserByAdminSchema,
  updateUserStatusSchema,
} from '../validators/user.validator';

const router = Router();

router.use(authenticate);

// Any authenticated user can update their permitted profile fields
router.patch(
  '/me/profile',
  validateRequest({ body: updateOwnProfileSchema }),
  patchOwnProfile
);

// Admin user management endpoints
router.get(
  '/',
  authorizeRoles('platform_admin', 'school_admin'),
  validateRequest({ query: listUsersQuerySchema }),
  getUsers
);
router.post(
  '/',
  authorizeRoles('platform_admin', 'school_admin'),
  validateRequest({ body: createUserSchema }),
  postUser
);
router.get(
  '/:id',
  validateRequest({ params: idParamSchema }),
  getUser
);
router.patch(
  '/:id',
  authorizeRoles('platform_admin', 'school_admin'),
  validateRequest({ params: idParamSchema, body: updateUserByAdminSchema }),
  patchUser
);
router.patch(
  '/:id/status',
  authorizeRoles('platform_admin', 'school_admin'),
  validateRequest({ params: idParamSchema, body: updateUserStatusSchema }),
  patchUserStatus
);

export default router;
