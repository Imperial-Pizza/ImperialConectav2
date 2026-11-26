'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Building2, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

import { useUser } from '@/components/ui/header/hooks/user';
import { DepartamentosToolbar } from './DepartamentosToolbar';
import { DepartamentosCards } from './DepartamentosCards';
import { DepartamentosPagination } from './DepartamentosPagination';
import { exportarDepartamentosCsv } from '../services/departamentosService';
import type { UseDepartamentosReturn } from '../hooks/useDepartamentos';
import type { Departamento } from '../types';

interface DepartamentosPanelProps {
  departamentos: UseDepartamentosReturn;
}

export function DepartamentosPanel({ departamentos }: DepartamentosPanelProps) {
  const router = useRouter();
  const { user } = useUser();
  const canManageModulos = Boolean(user);

  const {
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
  } = departamentos;

  const handleNavigateToDepartamento = (dep: Departamento) => {
    router.push(`/departamentos/${encodeURIComponent(dep.id)}`);
  };

  const handleExportCsv = () => {
    if (items.length === 0) {
      toast.error('Nenhum departamento disponível para exportar.');
      return;
    }
    exportarDepartamentosCsv(items);
    toast.success('Planilha de departamentos exportada com sucesso!');
  };

  const onSyncClick = async () => {
    try {
      const res = await handleSyncModulos();
      toast.success(
        `Módulos sincronizados no banco (${res.created} novos, ${res.updated} atualizados).`
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Não foi possível sincronizar os módulos do sistema.'
      );
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Toolbar */}
      <DepartamentosToolbar
        search={search}
        viewMode={viewMode}
        isLoading={isLoading}
        isSyncingModulos={isSyncingModulos}
        canManageModulos={canManageModulos}
        onSearchChange={setSearch}
        onViewModeChange={setViewMode}
        onSyncModulos={onSyncClick}
        onExportCsv={handleExportCsv}
        onRefresh={reload}
      />

      {isLoading ? (
        <div className="flex min-h-[240px] items-center justify-center rounded-3xl border border-slate-200/80 bg-white">
          <Loader2 className="h-8 w-8 animate-spin text-red-600" />
        </div>
      ) : error ? (
        <div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-center space-y-3">
          <p className="text-sm font-bold text-red-700">{error}</p>
          <button
            type="button"
            onClick={reload}
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all cursor-pointer"
          >
            Tentar novamente
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-12 text-center space-y-2">
          <Building2 className="mx-auto h-8 w-8 text-slate-300" />
          <p className="text-sm font-bold text-slate-700">Nenhum departamento encontrado</p>
          <p className="text-xs text-slate-500">
            {search.trim()
              ? 'Nenhum setor corresponde aos termos pesquisados.'
              : 'Ainda não há departamentos cadastrados no sistema.'}
          </p>
          {search.trim() && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="mt-2 text-xs font-bold text-red-600 hover:underline cursor-pointer"
            >
              Limpar busca
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <DepartamentosCards items={items} onViewDetail={handleNavigateToDepartamento} />

          <DepartamentosPagination
            currentPage={page}
            totalPages={totalPages}
            totalItems={total}
            itemsPerPage={perPage}
            onPageChange={setPage}
          />
        </div>
      )}
    </motion.div>
  );
}
