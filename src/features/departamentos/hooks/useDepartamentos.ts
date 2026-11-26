'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  fetchCatalogoModulos,
  fetchDepartamentos,
  fetchDepartamentoDetalhe,
  syncModulosDoSistema,
  updateDepartamentoModulos,
} from '../services/departamentosService';
import type {
  Departamento,
  DepartamentoDetalhe,
  DepartamentosViewMode,
  ModuloSistema,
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
  const [viewMode, setViewMode] = useState<DepartamentosViewMode>('table');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Catálogo de módulos persistidos no banco
  const [catalogoModulos, setCatalogoModulos] = useState<ModuloSistema[]>([]);
  const [isSyncingModulos, setIsSyncingModulos] = useState(false);
  const [isSavingModulos, setIsSavingModulos] = useState(false);

  // Estado do modal de detalhes (com lista de colaboradores e módulos do setor)
  const [selectedDetail, setSelectedDetail] = useState<DepartamentoDetalhe | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  // Debounce da busca e reset para página 1
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadCatalogoModulos = useCallback(async () => {
    try {
      const list = await fetchCatalogoModulos();
      setCatalogoModulos(list);
    } catch {
      // Silencioso caso ainda não sincronizado
    }
  }, []);

  const loadDepartamentos = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetchDepartamentos({
        search: debouncedSearch,
        page,
        perPage,
      });
      setItems(response.items || []);
      setTotal(response.total ?? 0);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar os departamentos cadastrados.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, page, perPage]);

  useEffect(() => {
    loadDepartamentos();
    loadCatalogoModulos();
  }, [loadDepartamentos, loadCatalogoModulos]);

  const openDetail = useCallback(async (dep: Departamento) => {
    setIsLoadingDetail(true);
    setSelectedDetail({
      ...dep,
      modulos: dep.modulos || [],
      disponivel: dep.disponivel ?? true,
      pessoas: [],
    });
    try {
      const detail = await fetchDepartamentoDetalhe(dep.id);
      setSelectedDetail(detail);
    } catch {
      // Mantém os dados básicos caso o detalhe falhe
    } finally {
      setIsLoadingDetail(false);
    }
  }, []);

  const closeDetail = useCallback(() => {
    setSelectedDetail(null);
  }, []);

  const handleSyncModulos = useCallback(async (): Promise<ModulosSyncResponse> => {
    setIsSyncingModulos(true);
    try {
      const res = await syncModulosDoSistema();
      setCatalogoModulos(res.items || []);
      await loadDepartamentos();
      if (selectedDetail) {
        const refreshed = await fetchDepartamentoDetalhe(selectedDetail.id);
        setSelectedDetail(refreshed);
      }
      return res;
    } finally {
      setIsSyncingModulos(false);
    }
  }, [loadDepartamentos, selectedDetail]);

  const handleSaveDepartamentoModulos = useCallback(
    async (departamentoId: string, modulosSlugs: string[]) => {
      setIsSavingModulos(true);
      try {
        const res = await updateDepartamentoModulos(departamentoId, modulosSlugs);
        setItems((prev) =>
          prev.map((dep) =>
            dep.id === departamentoId
              ? { ...dep, modulos: res.modulos, disponivel: res.disponivel }
              : dep
          )
        );
        setSelectedDetail((prev) =>
          prev && prev.id === departamentoId
            ? { ...prev, modulos: res.modulos, disponivel: res.disponivel }
            : prev
        );
        return res;
      } finally {
        setIsSavingModulos(false);
      }
    },
    []
  );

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
    reload: loadDepartamentos,
    selectedDetail,
    isLoadingDetail,
    openDetail,
    closeDetail,
    catalogoModulos,
    isSyncingModulos,
    isSavingModulos,
    handleSyncModulos,
    handleSaveDepartamentoModulos,
  };
}

export type UseDepartamentosReturn = ReturnType<typeof useDepartamentos>;
