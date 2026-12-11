import { apiRequest } from './apiClient';
import { HealthReport, LabSubject, ValidationSampleResult } from '@/types/api';

export async function fetchBackendHealth(probe: 'ping' | 'write' = 'ping'): Promise<{
  httpStatus: number;
  report: HealthReport;
}> {
  const { status, body } = await apiRequest<HealthReport>(`/health?probe=${probe}`, {
    method: 'GET',
    cache: 'no-store',
    // Allow 503 so the UI can display degraded DB status from the backend response
    allowStatusCodes: [503],
  });

  return {
    httpStatus: status,
    report: body.data,
  };
}

export async function testBackendValidation(payload: {
  clientName: string;
  subject?: LabSubject;
}): Promise<ValidationSampleResult> {
  const { body } = await apiRequest<ValidationSampleResult>('/health/validate', {
    method: 'POST',
    body: payload,
  });

  return body.data;
}
