import { useCallback, useEffect, useState } from 'react';
import { ApiClientError } from '../services/apiClient';
import { fetchBackendHealth } from '../services/health.service';
import { HealthReport } from '../types/api';

export function useBackendHealth(probeDb: boolean = false) {
  const [health, setHealth] = useState<HealthReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const report = await fetchBackendHealth(probeDb);
      setHealth(report);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to reach Express backend health endpoint'
      );
      setHealth(null);
    } finally {
      setLoading(false);
    }
  }, [probeDb]);

  useEffect(() => {
    void checkHealth();
  }, [checkHealth]);

  return { health, loading, error, refresh: checkHealth };
}
