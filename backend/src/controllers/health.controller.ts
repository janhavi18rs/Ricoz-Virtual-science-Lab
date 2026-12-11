import { Request, Response } from 'express';
import { checkSystemHealth } from '../services/health.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import {
  HealthQueryInput,
  HealthValidationSampleInput,
} from '../validators/health.validator';

export const getHealth = asyncHandler(async (req: Request, res: Response) => {
  const { probe } = req.query as unknown as HealthQueryInput;
  const report = await checkSystemHealth(probe);
  const statusCode = report.database.connected ? 200 : 503;

  return sendSuccess(
    res,
    report,
    statusCode,
    report.database.connected
      ? 'Service and database are healthy'
      : 'Service is running but database is not connected'
  );
});

export const postValidationSample = asyncHandler(async (req: Request, res: Response) => {
  const payload = req.body as HealthValidationSampleInput;

  return sendSuccess(
    res,
    {
      received: payload,
      validatedAt: new Date().toISOString(),
    },
    200,
    'Request payload validated successfully'
  );
});
