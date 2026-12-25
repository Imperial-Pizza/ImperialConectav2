'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAutoRefresh } from '@/lib/hooks/useAutoRefresh';

const REFRESH_INTERVAL_MS = 4_000;

export function usePollingRefresh<T>(
  loadItems: () => Promise<T[]>,
  loadErrorMessage: string,
  loadVersion: () => Promise<string>,
) {
  const [items, setItems] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(false);
  const currentVersion = useRef<string | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const checkAndLoad = useCallback(async () => {
    try {
      const nextVersion = await loadVersion();
      if (currentVersion.current === nextVersion) return;
      const latestItems = await loadItems();
      if (mounted.current) {
        setItems(latestItems);
        setError(null);
        currentVersion.current = nextVersion;
      }
    } catch (err) {
      if (mounted.current) setError(loadErrorMessage);
      throw err;
    } finally {
      if (mounted.current) setIsLoading(false);
    }
  }, [loadItems, loadErrorMessage, loadVersion]);

  const { triggerNow } = useAutoRefresh(checkAndLoad, {
    intervalMs: REFRESH_INTERVAL_MS,
    enabled: true,
    immediate: true,
  });

  return { items, setItems, isLoading, error, refresh: triggerNow };
}
