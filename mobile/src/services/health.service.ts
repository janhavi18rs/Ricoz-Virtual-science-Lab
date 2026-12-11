import { HealthReport } from '../types/api';
import { apiRequest } from './apiClient';

export async function fetchBackendHealth(probeDb: boolean = false): Promise<HealthReport> {
  const path = probeDb ? '/health?probe=write' : '/health';
  const { body } = await apiRequest<HealthReport>(path, {
    method: 'GET',
    allowStatusCodes: [503],
    skipAuthRefresh: true,
  });
  return body.data;
}
