import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/database';
import { env } from './config/env';
import { logger, maskMongoUri } from './utils/logger';

async function startServer(): Promise<void> {
  try {
    await connectDatabase();
    logger.info('Connected to MongoDB', { uri: maskMongoUri(env.MONGODB_URI) });
  } catch (error) {
    if (env.NODE_ENV === 'production') {
      logger.error('Failed to connect to MongoDB at startup', {
        error: error instanceof Error ? error.message : String(error),
      });
      process.exit(1);
    }
    logger.warn(
      'MongoDB is not reachable at startup. Server will start in degraded mode until MongoDB is available.'
    );
  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info('Virtual Science Lab API listening', {
      port: env.PORT,
      apiPrefix: env.API_PREFIX,
      trustProxy: env.TRUST_PROXY,
    });
  });

  const shutdown = async (signal: string) => {
    logger.info('Shutting down HTTP server and MongoDB connection', { signal });
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled promise rejection', {
      reason: reason instanceof Error ? reason.message : String(reason),
    });
  });
  process.on('uncaughtException', (error) => {
    logger.error('Uncaught exception', {
      message: error.message,
      stack: error.stack,
    });
    process.exit(1);
  });
}

void startServer();
