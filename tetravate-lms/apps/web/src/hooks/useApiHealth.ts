import { useState, useEffect, useCallback } from 'react';
import { apiService } from '../services/api';
import { HealthCheckData } from '../types';

export function useApiHealth() {
  const [health, setHealth] = useState<HealthCheckData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiService.getHealth();
      if (response.success && response.data) {
        setHealth(response.data);
      } else {
        setError(response.message || 'Unable to connect to backend API');
        setHealth(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection failed');
      setHealth(null);
    } finally {
      setLoading(false);
      setLastChecked(new Date());
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  return { health, loading, error, lastChecked, refetch: checkHealth };
}
