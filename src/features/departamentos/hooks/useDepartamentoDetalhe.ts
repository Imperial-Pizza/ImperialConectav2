'use client';

import { useState, useEffect, useCallback } from 'react';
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

  const loadData = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const [detail, catalogo] = await Promise.all([
        fetchDepartamentoDetalhe(id),
        fetchCatalogoModulos().catch(() => [] as ModuloSistema[]),
      ]);
      setDepartamento(detail);
      setCatalogoModulos(catalogo);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar os dados deste departamento.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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

  return {
    activeSubModule,
    setActiveSubModule,
    departamento,
    catalogoModulos,
    isLoading,
    error,
    reload: loadData,
    isSavingModulos,
    isSyncingModulos,
    handleSaveModulos,
    handleSyncModulos,
  };
}

export type UseDepartamentoDetalheReturn = ReturnType<typeof useDepartamentoDetalhe>;
