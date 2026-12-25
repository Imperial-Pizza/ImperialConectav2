'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export interface UseAutoRefreshOptions {
  /** Intervalo base em milissegundos (padrão: 5000ms) */
  intervalMs?: number;
  /** Habilita/desabilita o polling automático (padrão: true) */
  enabled?: boolean;
  /** Executa uma vez imediatamente ao montar ou quando enabled/callback mudarem (padrão: false) */
  immediate?: boolean;
  /** Intervalo máximo em ms durante backoff exponencial em caso de erro (padrão: 60000ms) */
  maxBackoffMs?: number;
}

export interface UseAutoRefreshReturn {
  /** Timestamp da última atualização bem-sucedida */
  lastUpdatedAt: Date | null;
  /** Indica se a última tentativa de atualização falhou */
  hasError: boolean;
  /** Indica se há uma atualização em andamento no momento */
  isRefreshing: boolean;
  /** Dispara uma atualização imediata manualmente */
  triggerNow: () => Promise<void>;
}

/**
 * Hook compartilhado para atualização automática silenciosa (polling).
 * - Pausa automaticamente quando a aba está oculta (`visibilityState !== 'visible'`)
 * - Dispara ao retornar o foco ou visibilidade para a aba
 * - Evita requisições sobrepostas (`inFlightRef`)
 * - Aplica backoff exponencial em caso de falha até `maxBackoffMs`
 */
export function useAutoRefresh(
  callback: () => Promise<unknown> | unknown,
  options: UseAutoRefreshOptions = {}
): UseAutoRefreshReturn {
  const {
    intervalMs = 5_000,
    enabled = true,
    immediate = false,
    maxBackoffMs = 60_000,
  } = options;

  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);
  const [hasError, setHasError] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  const mountedRef = useRef(true);
  const inFlightRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const currentDelayRef = useRef(intervalMs);

  useEffect(() => {
    currentDelayRef.current = intervalMs;
  }, [intervalMs]);

  const clearScheduled = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const runTick = useCallback(async (): Promise<boolean> => {
    if (inFlightRef.current) return true;
    inFlightRef.current = true;
    if (mountedRef.current) setIsRefreshing(true);

    try {
      await callbackRef.current();
      if (mountedRef.current) {
        setLastUpdatedAt(new Date());
        setHasError(false);
      }
      currentDelayRef.current = intervalMs;
      return true;
    } catch {
      if (mountedRef.current) {
        setHasError(true);
      }
      currentDelayRef.current = Math.min(
        Math.max(currentDelayRef.current * 2, intervalMs),
        maxBackoffMs
      );
      return false;
    } finally {
      inFlightRef.current = false;
      if (mountedRef.current) setIsRefreshing(false);
    }
  }, [intervalMs, maxBackoffMs]);

  const scheduleNext = useCallback(() => {
    clearScheduled();
    if (!enabled || !mountedRef.current) return;

    timerRef.current = window.setTimeout(async () => {
      if (!mountedRef.current || !enabled) return;
      if (document.visibilityState === 'visible') {
        await runTick();
      }
      scheduleNext();
    }, currentDelayRef.current);
  }, [clearScheduled, enabled, runTick]);

  const triggerNow = useCallback(async () => {
    await runTick();
    scheduleNext();
  }, [runTick, scheduleNext]);

  useEffect(() => {
    mountedRef.current = true;

    if (!enabled) {
      clearScheduled();
      return () => {
        mountedRef.current = false;
      };
    }

    if (immediate) {
      void runTick().then(() => {
        scheduleNext();
      });
    } else {
      scheduleNext();
    }

    const onVisibleOrFocus = () => {
      if (document.visibilityState === 'visible' && enabled) {
        void triggerNow();
      }
    };

    window.addEventListener('focus', onVisibleOrFocus);
    document.addEventListener('visibilitychange', onVisibleOrFocus);

    return () => {
      mountedRef.current = false;
      clearScheduled();
      window.removeEventListener('focus', onVisibleOrFocus);
      document.removeEventListener('visibilitychange', onVisibleOrFocus);
    };
  }, [enabled, immediate, runTick, scheduleNext, triggerNow, clearScheduled]);

  return {
    lastUpdatedAt,
    hasError,
    isRefreshing,
    triggerNow,
  };
}
