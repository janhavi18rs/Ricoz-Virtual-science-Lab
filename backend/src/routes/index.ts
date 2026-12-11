import { RequestHandler, Router } from 'express';
import { createAuthRoutes } from './auth.routes';
import classRoutes from './class.routes';
import experimentRoutes from './experiment.routes';
import healthRoutes from './health.routes';
import platformRoutes from './platform.routes';
import rbacRoutes from './rbac.routes';
import schoolRoutes from './school.routes';
import schoolAdminRoutes from './schoolAdmin.routes';
import studentRoutes from './student.routes';
import teacherRoutes from './teacher.routes';
import userRoutes from './user.routes';

export function createApiRoutes(authLimiter?: RequestHandler): Router {
  const router = Router();

  router.use('/health', healthRoutes);
  router.use('/auth', createAuthRoutes(authLimiter));
  router.use('/schools', schoolRoutes);
  router.use('/classes', classRoutes);
  router.use('/school-admin', schoolAdminRoutes);
  router.use('/teacher', teacherRoutes);
  router.use('/student', studentRoutes);
  router.use('/users', userRoutes);
  router.use('/experiments', experimentRoutes);
  router.use('/platform', platformRoutes);
  router.use('/rbac', rbacRoutes);

  return router;
}
