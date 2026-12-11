import rateLimit from 'express-rate-limit';
import { env } from '../config/env';
import { sendError } from '../utils/apiResponse';

export interface AuthRateLimiterOptions {
  windowMs?: number;
  max?: number;
}

/**
 * Creates a rate limiter for sensitive authentication endpoints.
 */
export function createAuthRateLimiter(options: AuthRateLimiterOptions = {}) {
  return rateLimit({
    windowMs: options.windowMs ?? env.AUTH_RATE_LIMIT_WINDOW_MS,
    max: options.max ?? env.AUTH_RATE_LIMIT_MAX,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) => {
      sendError(
        res,
        429,
        'RATE_LIMIT_EXCEEDED',
        'Too many authentication attempts. Please try again later.'
      );
    },
  });
}

/**
 * General API rate limiter protecting all endpoints from abuse in production/development.
 */
export function createApiRateLimiter(options: AuthRateLimiterOptions = {}) {
  return rateLimit({
    windowMs: options.windowMs ?? env.API_RATE_LIMIT_WINDOW_MS,
    max: options.max ?? env.API_RATE_LIMIT_MAX,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => env.NODE_ENV === 'test' && options.max === undefined,
    handler: (_req, res) => {
      sendError(
        res,
        429,
        'API_RATE_LIMIT_EXCEEDED',
        'Too many API requests. Please slow down and try again shortly.'
      );
    },
  });
}

export const authRateLimiter = createAuthRateLimiter();
export const apiRateLimiter = createApiRateLimiter();
