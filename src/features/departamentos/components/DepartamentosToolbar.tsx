'use client';

import {
  LayoutGrid,
  LayoutList,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import type { DepartamentosViewMode } from '../types';

interface DepartamentosToolbarProps {
  search: string;
  viewMode: DepartamentosViewMode;
  isLoading?: boolean;
  isSyncingModulos?: boolean;
  canManageModulos?: boolean;
  onSearchChange: (value: string) => void;
  onViewModeChange: (mode: DepartamentosViewMode) => void;
  onSyncModulos?: () => void;
  onExportCsv?: () => void;
  onRefresh?: () => void;
}

export function DepartamentosToolbar({
  search,
  viewMode,
  isSyncingModulos = false,
  canManageModulos = false,
  onSearchChange,
  onViewModeChange,
  onSyncModulos,
}: DepartamentosToolbarProps) {
  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-xs space-y-4 sm:space-y-6">
      {/* Seção 1: Cabeçalho com Título + Botão de Sincronização de Módulos */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight leading-tight">
            Departamentos Cadastrados
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-500 font-medium mt-0.5 sm:mt-1">
            Visualize os setores, centros de custo, equipes e os módulos do sistema vinculados no banco
          </p>
        </div>

        {canManageModulos && onSyncModulos && (
          <button
            type="button"
            onClick={onSyncModulos}
            disabled={isSyncingModulos}
            title="Sincronizar manifesto de módulos do sistema com o banco de dados"
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold transition-all shadow-xs cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncingModulos ? 'animate-spin' : ''}`} />
            <span>{isSyncingModulos ? 'Sincronizando...' : 'Sincronizar Módulos'}</span>
          </button>
        )}
      </div>

      {/* Linha Divisória Sutil */}
      <div className="border-t border-slate-100" />

      {/* Seção 2: Linha Principal (Busca e Modo de Visualização) */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Campo de Busca Expansível */}
        <div className="relative flex-1 max-w-lg min-w-0">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar por nome, código ou centro de custo..."
            aria-label="Buscar departamentos"
            className="w-full pl-9 pr-8 py-2.5 bg-slate-50/90 hover:bg-slate-100/60 focus:bg-white border border-slate-200/90 rounded-xl text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/10 transition-all shadow-2xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 cursor-pointer"
              title="Limpar busca"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Lado Direito: Alternador Lista / Cards */}
        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
          <div
            className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/80 shrink-0 shadow-2xs"
            role="group"
            aria-label="Modo de visualização"
          >
            <button
              type="button"
              onClick={() => onViewModeChange('table')}
              title="Visualização em Lista"
              aria-label="Visualização em Lista"
              aria-pressed={viewMode === 'table'}
              className={`p-2 rounded-lg transition-all cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              <LayoutList className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('cards')}
              title="Visualização em Cards"
              aria-label="Visualização em Cards"
              aria-pressed={viewMode === 'cards'}
              className={`p-2 rounded-lg transition-all cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
