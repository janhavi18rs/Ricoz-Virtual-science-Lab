import { RequestHandler, Router } from 'express';
import {
  acceptInvite,
  changePassword,
  getMe,
  login,
  logout,
  refresh,
} from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';
import { authRateLimiter } from '../middleware/rateLimiter';
import { validateRequest } from '../middleware/validateRequest';
import {
  acceptInviteSchema,
  changePasswordSchema,
  loginSchema,
} from '../validators/auth.validator';

export function createAuthRoutes(limiter: RequestHandler = authRateLimiter): Router {
  const router = Router();

  router.post('/login', limiter, validateRequest({ body: loginSchema }), login);
  router.post('/refresh', limiter, refresh);
  router.post(
    '/accept-invite',
    limiter,
    validateRequest({ body: acceptInviteSchema }),
    acceptInvite
  );
  router.post('/logout', authenticate, logout);
  router.get('/me', authenticate, getMe);
  router.patch(
    '/change-password',
    limiter,
    authenticate,
    validateRequest({ body: changePasswordSchema }),
    changePassword
  );

  return router;
}
