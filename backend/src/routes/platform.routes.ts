import { Router } from 'express';
import {
  exportUsageAnalytics,
  getAuditLogs,
  getOverview,
  getSettings,
  getUsageAnalytics,
  patchSettings,
} from '../controllers/platform.controller';
import { authenticate, authorizeRoles } from '../middleware/auth';
import { validateRequest } from '../middleware/validateRequest';
import {
  analyticsUsageQuerySchema,
  listAuditLogsQuerySchema,
  updatePlatformSettingsSchema,
} from '../validators/platform.validator';

const router = Router();

router.use(authenticate);
router.use(authorizeRoles('platform_admin'));

router.get('/analytics/overview', getOverview);
router.get(
  '/analytics/usage',
  validateRequest({ query: analyticsUsageQuerySchema }),
  getUsageAnalytics
);
router.get(
  '/analytics/export',
  validateRequest({ query: analyticsUsageQuerySchema }),
  exportUsageAnalytics
);
router.get('/settings', getSettings);
router.patch(
  '/settings',
  validateRequest({ body: updatePlatformSettingsSchema }),
  patchSettings
);
router.get(
  '/audit-logs',
  validateRequest({ query: listAuditLogsQuerySchema }),
  getAuditLogs
);

export default router;
