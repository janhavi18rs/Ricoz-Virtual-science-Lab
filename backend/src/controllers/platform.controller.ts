import { Request, Response } from 'express';
import { listAuditLogs } from '../services/auditLog.service';
import {
  getOrCreatePlatformSettings,
  getPlatformOverview,
  updatePlatformSettings,
} from '../services/platform.service';
import {
  exportPlatformAnalyticsCsv,
  getPlatformUsageAnalyticsFiltered,
} from '../services/reports.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import {
  AnalyticsUsageQueryInput,
  ListAuditLogsQueryInput,
  UpdatePlatformSettingsInput,
} from '../validators/platform.validator';

export const getOverview = asyncHandler(async (_req: Request, res: Response) => {
  const overview = await getPlatformOverview();
  return sendSuccess(res, overview, 200);
});

export const getUsageAnalytics = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as AnalyticsUsageQueryInput;
  const analytics = await getPlatformUsageAnalyticsFiltered(query);
  return sendSuccess(res, analytics, 200);
});

export const exportUsageAnalytics = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as AnalyticsUsageQueryInput;
  const csv = await exportPlatformAnalyticsCsv(query);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="platform-analytics.csv"');
  return res.status(200).send(csv);
});

export const getSettings = asyncHandler(async (_req: Request, res: Response) => {
  const settings = await getOrCreatePlatformSettings();
  return sendSuccess(res, { settings }, 200);
});

export const patchSettings = asyncHandler(async (req: Request, res: Response) => {
  const settings = await updatePlatformSettings(
    req.user!,
    req.body as UpdatePlatformSettingsInput
  );
  return sendSuccess(res, { settings }, 200, 'Platform settings updated');
});

export const getAuditLogs = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as ListAuditLogsQueryInput;
  const result = await listAuditLogs(query);
  return sendSuccess(res, { logs: result.logs }, 200, undefined, result.meta);
});
