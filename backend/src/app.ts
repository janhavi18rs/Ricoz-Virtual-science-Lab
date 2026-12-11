import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { Application, RequestHandler } from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFound';
import { apiRateLimiter } from './middleware/rateLimiter';
import { sanitizeNoSql } from './middleware/sanitizeNoSql';
import { createApiRoutes } from './routes';
import { AppError } from './utils/appError';
import { attachRequestContext } from './utils/logger';

export interface CreateAppOptions {
  authRateLimiter?: RequestHandler;
}

export function createApp(options: CreateAppOptions = {}): Application {
  const app = express();

  if (env.TRUST_PROXY) {
    app.set('trust proxy', 1);
  }

  app.use(attachRequestContext);
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || env.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(
          new AppError(
            `Origin ${origin} is not allowed by CORS`,
            403,
            'CORS_ORIGIN_FORBIDDEN'
          )
        );
      },
      credentials: true,
    })
  );
  app.use(compression());
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(sanitizeNoSql);

  if (env.NODE_ENV !== 'test') {
    app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
  }

  app.get('/', (_req, res) => {
    res.status(200).json({
      success: true,
      message: 'Virtual Science Lab API',
      healthEndpoint: `${env.API_PREFIX}/health`,
    });
  });

  app.use(env.API_PREFIX, apiRateLimiter, createApiRoutes(options.authRateLimiter));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
