'use client';

import { useCallback, useEffect, useState } from 'react';
import { ApiClientError } from '@/services/apiClient';
import { fetchBackendHealth } from '@/services/health.service';
import { HealthReport } from '@/types/api';

interface UseBackendHealthState {
  loading: boolean;
  httpStatus: number | null;
  report: HealthReport | null;
  error: string | null;
  refresh: (probe?: 'ping' | 'write') => Promise<void>;
}

export function useBackendHealth(): UseBackendHealthState {
  const [loading, setLoading] = useState(true);
  const [httpStatus, setHttpStatus] = useState<number | null>(null);
  const [report, setReport] = useState<HealthReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async (probe: 'ping' | 'write' = 'ping') => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchBackendHealth(probe);
      setHttpStatus(result.httpStatus);
      setReport(result.report);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setHttpStatus(err.status);
        setError(`${err.code}: ${err.message}`);
      } else if (err instanceof Error) {
        setHttpStatus(null);
        setError(err.message);
      } else {
        setHttpStatus(null);
        setError('Failed to reach backend API');
      }
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh('ping');
  }, [refresh]);

  return {
    loading,
    httpStatus,
    report,
    error,
    refresh,
  };
}
