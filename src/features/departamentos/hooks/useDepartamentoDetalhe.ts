'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAutoRefresh } from '@/lib/hooks/useAutoRefresh';
import {
  fetchCatalogoModulos,
  fetchDepartamentoDetalhe,
  syncModulosDoSistema,
  updateDepartamentoModulos,
} from '../services/departamentosService';
import type {
  DepartamentoDetalhe,
  DepartamentoDetalheSubModule,
  ModuloSistema,
} from '../types';

export function useDepartamentoDetalhe(id: string) {
  const [activeSubModule, setActiveSubModule] =
    useState<DepartamentoDetalheSubModule>('colaboradores');
  const [departamento, setDepartamento] = useState<DepartamentoDetalhe | null>(null);
  const [catalogoModulos, setCatalogoModulos] = useState<ModuloSistema[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSavingModulos, setIsSavingModulos] = useState(false);
  const [isSyncingModulos, setIsSyncingModulos] = useState(false);

  const loadData = useCallback(
    async (silent = false) => {
      if (!id) return;
      if (!silent) {
        setIsLoading(true);
        setError(null);
      }
      try {
        const [detail, catalogo] = await Promise.all([
          fetchDepartamentoDetalhe(id),
          fetchCatalogoModulos().catch(() => [] as ModuloSistema[]),
        ]);
        setDepartamento(detail);
        setCatalogoModulos(catalogo);
        setError(null);
      } catch (err) {
        if (!silent) {
          setError(
            err instanceof Error
              ? err.message
              : 'Não foi possível carregar os dados deste departamento.'
          );
        } else {
          throw err;
        }
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  useAutoRefresh(() => loadData(true), {
    intervalMs: 30_000,
    enabled: Boolean(id) && !isSavingModulos && !isSyncingModulos,
    immediate: false,
  });

  const handleSaveModulos = useCallback(
    async (modulosSlugs: string[]) => {
      if (!departamento) return;
      setIsSavingModulos(true);
      try {
        const res = await updateDepartamentoModulos(departamento.id, modulosSlugs);
        setDepartamento((prev) =>
          prev
            ? {
                ...prev,
                modulos: res.modulos,
                disponivel: res.disponivel,
              }
            : prev
        );
        return res;
      } finally {
        setIsSavingModulos(false);
      }
    },
    [departamento]
  );

  const handleSyncModulos = useCallback(async () => {
    setIsSyncingModulos(true);
    try {
      const res = await syncModulosDoSistema();
      setCatalogoModulos(res.items || []);
      if (id) {
        const refreshed = await fetchDepartamentoDetalhe(id);
        setDepartamento(refreshed);
      }
      return res;
    } finally {
      setIsSyncingModulos(false);
    }
  }, [id]);

  const reload = useCallback(() => loadData(false), [loadData]);

  return {
    activeSubModule,
    setActiveSubModule,
    departamento,
    catalogoModulos,
    isLoading,
    error,
    reload,
    isSavingModulos,
    isSyncingModulos,
    handleSaveModulos,
    handleSyncModulos,
  };
}

export type UseDepartamentoDetalheReturn = ReturnType<typeof useDepartamentoDetalhe>;
