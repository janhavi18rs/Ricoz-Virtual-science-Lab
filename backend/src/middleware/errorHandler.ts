import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { sendError } from '../utils/apiResponse';
import { AppError } from '../utils/appError';
import { logger } from '../utils/logger';

interface MongoDuplicateKeyError extends Error {
  code?: number;
  keyValue?: Record<string, unknown>;
}

/**
 * Centralized Express error-handling middleware.
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): Response {
  if (err instanceof AppError) {
    return sendError(res, err.statusCode, err.code, err.message, err.details);
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      path: issue.path.join('.') || 'root',
      message: issue.message,
    }));
    return sendError(res, 400, 'VALIDATION_ERROR', 'Request validation failed', details);
  }

  if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
    return sendError(res, 400, 'INVALID_JSON', 'Malformed JSON request body');
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({
      path: e.path,
      message: e.message,
    }));
    return sendError(res, 422, 'DATABASE_VALIDATION_ERROR', 'Database validation failed', details);
  }

  if (err instanceof mongoose.Error.CastError) {
    return sendError(res, 400, 'INVALID_IDENTIFIER', `Invalid value for ${err.path}`);
  }

  const mongoErr = err as MongoDuplicateKeyError;
  if (mongoErr && mongoErr.code === 11000) {
    return sendError(
      res,
      409,
      'DUPLICATE_RESOURCE',
      'Resource already exists',
      mongoErr.keyValue
    );
  }

  logger.error('Unhandled API error', {
    requestId: req.requestId,
    method: req.method,
    path: req.originalUrl,
    errorMessage: err instanceof Error ? err.message : String(err),
    ...(env.NODE_ENV !== 'production' && err instanceof Error ? { stack: err.stack } : {}),
  });

  const message =
    env.NODE_ENV === 'production'
      ? 'An unexpected internal error occurred'
      : err instanceof Error
        ? err.message
        : 'Unknown internal error';

  return sendError(res, 500, 'INTERNAL_SERVER_ERROR', message);
}
