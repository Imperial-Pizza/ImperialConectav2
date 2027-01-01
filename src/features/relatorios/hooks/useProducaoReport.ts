'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAutoRefresh } from '@/lib/hooks/useAutoRefresh';
import {
  loadProducaoDateRange,
  saveProducaoDateRange,
} from '../utils/producaoReportHelpers';

/**
 * Hook compartilhado pelos relatórios de Produção da Cozinha.
 * Mantém o período sincronizado entre painéis e atualiza automaticamente a cada 30s.
 */
export function useProducaoReport<T>(
  fetcher: (dataInicio: string, dataFim: string) => Promise<T>,
  errorMessage: string,
) {
  const initialRange = loadProducaoDateRange();
  const [dataInicio, setDataInicioState] = useState(initialRange.inicio);
  const [dataFim, setDataFimState] = useState(initialRange.fim);
  const [dados, setDados] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const setDataInicio = useCallback(
    (val: string) => {
      setDataInicioState(val);
      saveProducaoDateRange(val, dataFim);
    },
    [dataFim],
  );

  const setDataFim = useCallback(
    (val: string) => {
      setDataFimState(val);
      saveProducaoDateRange(dataInicio, val);
    },
    [dataInicio],
  );

  const setDateRange = useCallback((inicio: string, fim: string) => {
    setDataInicioState(inicio);
    setDataFimState(fim);
    saveProducaoDateRange(inicio, fim);
  }, []);

  const carregar = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setIsLoading(true);
        const res = await fetcher(dataInicio, dataFim);
        setDados(res);
      } catch (err) {
        if (!silent) {
          toast.error(err instanceof Error ? err.message : errorMessage);
        }
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [fetcher, dataInicio, dataFim, errorMessage],
  );

  useEffect(() => {
    void carregar(false);
  }, [carregar]);

  const { isRefreshing, lastUpdatedAt } = useAutoRefresh(
    () => carregar(true),
    { intervalMs: 30_000, enabled: true },
  );

  return {
    dataInicio,
    dataFim,
    setDataInicio,
    setDataFim,
    setDateRange,
    dados,
    isLoading,
    isRefreshing,
    lastUpdatedAt,
    recarregar: () => void carregar(false),
  };
}
