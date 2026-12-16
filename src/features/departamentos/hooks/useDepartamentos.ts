'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAutoRefresh } from '@/lib/hooks/useAutoRefresh';
import {
  fetchDepartamentos,
  syncModulosDoSistema,
} from '../services/departamentosService';
import type {
  Departamento,
  DepartamentosViewMode,
  ModulosSyncResponse,
} from '../types';

const DEFAULT_PER_PAGE = 10;

export function useDepartamentos() {
  const [items, setItems] = useState<Departamento[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [perPage] = useState(DEFAULT_PER_PAGE);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [viewMode, setViewMode] = useState<DepartamentosViewMode>('cards');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSyncingModulos, setIsSyncingModulos] = useState(false);

  // Debounce da busca e reset para página 1
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadDepartamentos = useCallback(
    async (silent = false) => {
      if (!silent) {
        setIsLoading(true);
        setError(null);
      }
      try {
        const response = await fetchDepartamentos({
          search: debouncedSearch,
          page,
          perPage,
        });
        setItems(response.items || []);
        setTotal(response.total ?? 0);
        setError(null);
      } catch (err) {
        if (!silent) {
          setError(
            err instanceof Error
              ? err.message
              : 'Não foi possível carregar os departamentos cadastrados.'
          );
        } else {
          throw err;
        }
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [debouncedSearch, page, perPage]
  );

  useAutoRefresh(() => loadDepartamentos(true), {
    intervalMs: 30_000,
    enabled: !isSyncingModulos,
    immediate: false,
  });

  useEffect(() => {
    loadDepartamentos();
  }, [loadDepartamentos]);

  const handleSyncModulos = useCallback(async (): Promise<ModulosSyncResponse> => {
    setIsSyncingModulos(true);
    try {
      const res = await syncModulosDoSistema();
      await loadDepartamentos();
      return res;
    } finally {
      setIsSyncingModulos(false);
    }
  }, [loadDepartamentos]);

  const reload = useCallback(() => loadDepartamentos(false), [loadDepartamentos]);

  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return {
    items,
    total,
    page,
    perPage,
    totalPages,
    setPage,
    search,
    setSearch,
    viewMode,
    setViewMode,
    isLoading,
    error,
    reload,
    isSyncingModulos,
    handleSyncModulos,
  };
}

export type UseDepartamentosReturn = ReturnType<typeof useDepartamentos>;
