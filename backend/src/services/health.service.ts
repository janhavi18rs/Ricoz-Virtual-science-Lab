import { getDatabaseHealth } from '../config/database';
import { env } from '../config/env';
import { SystemHeartbeat } from '../models/systemHeartbeat.model';

export interface HealthReport {
  status: 'ok' | 'degraded';
  service: string;
  environment: string;
  timestamp: string;
  uptimeSeconds: number;
  database: {
    state: string;
    connected: boolean;
    latencyMs: number | null;
    databaseName: string | null;
    writeProbeOk?: boolean;
  };
}

/**
 * Checks API runtime and MongoDB connectivity (with optional Mongoose write probe).
 */
export async function checkSystemHealth(probe: 'ping' | 'write' = 'ping'): Promise<HealthReport> {
  const dbHealth = await getDatabaseHealth();
  let writeProbeOk: boolean | undefined;

  if (probe === 'write' && dbHealth.connected) {
    const doc = await SystemHeartbeat.create({
      service: 'virtual-science-lab-api',
      checkedAt: new Date(),
      note: 'Health write probe',
    });
    writeProbeOk = Boolean(doc._id);
  }

  return {
    status: dbHealth.connected ? 'ok' : 'degraded',
    service: 'virtual-science-lab-api',
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    database: {
      ...dbHealth,
      ...(writeProbeOk !== undefined ? { writeProbeOk } : {}),
    },
  };
}
