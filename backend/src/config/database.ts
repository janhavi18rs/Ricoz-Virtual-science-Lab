import mongoose from 'mongoose';
import { env } from './env';

export type DatabaseState = 'disconnected' | 'connected' | 'connecting' | 'disconnecting' | 'unknown';

const READY_STATE_MAP: Record<number, DatabaseState> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * Connects to MongoDB using Mongoose and the configured MONGODB_URI.
 */
export async function connectDatabase(uri: string = env.MONGODB_URI): Promise<typeof mongoose> {
  mongoose.set('strictQuery', true);

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB connection error:', err);
  });

  mongoose.connection.on('disconnected', () => {
    if (env.NODE_ENV !== 'test') {
      console.warn('MongoDB disconnected');
    }
  });

  return mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
    maxPoolSize: 20,
    minPoolSize: 2,
  });
}

/**
 * Gracefully closes the active MongoDB connection.
 */
export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

/**
 * Returns the current Mongoose connection state and runs an optional admin ping.
 */
export async function getDatabaseHealth(): Promise<{
  state: DatabaseState;
  connected: boolean;
  latencyMs: number | null;
  databaseName: string | null;
}> {
  const readyState = mongoose.connection.readyState;
  const state = READY_STATE_MAP[readyState] ?? 'unknown';

  if (readyState !== 1 || !mongoose.connection.db) {
    return {
      state,
      connected: false,
      latencyMs: null,
      databaseName: null,
    };
  }

  const start = performance.now();
  await mongoose.connection.db.admin().ping();
  const latencyMs = Math.round((performance.now() - start) * 100) / 100;

  return {
    state,
    connected: true,
    latencyMs,
    databaseName: mongoose.connection.name || null,
  };
}
