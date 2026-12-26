'use client';

import {
  Building2,
  Download,
  LayoutGrid,
  LayoutList,
  Plus,
  Search,
  X,
} from 'lucide-react';

import { CATEGORIAS_FORNECEDOR, FILTRO_TODAS } from '../../utils/constants';
import { CustomSelect } from '@/components/ui/CustomSelect';
import type { EstoqueViewMode } from '../../types';
import type { FornecedorStatusFilter } from '../../hooks/useFornecedores';

interface FornecedoresToolbarProps {
  search: string;
  categoria: string;
  statusFilter: FornecedorStatusFilter;
  viewMode: EstoqueViewMode;
  totalCount?: number;
  filteredCount?: number;
  onSearchChange: (value: string) => void;
  onCategoriaChange: (value: string) => void;
  onStatusFilterChange: (status: FornecedorStatusFilter) => void;
  onViewModeChange: (mode: EstoqueViewMode) => void;
  onExportCsv: () => void;
  onAddFornecedor: () => void;
}

export function FornecedoresToolbar({
  search,
  categoria,
  statusFilter,
  viewMode,
  totalCount,
  filteredCount,
  onSearchChange,
  onCategoriaChange,
  onStatusFilterChange,
  onViewModeChange,
  onExportCsv,
  onAddFornecedor,
}: FornecedoresToolbarProps) {
  const categoriaOptions = [
    { value: FILTRO_TODAS, label: 'Todas as Categorias' },
    ...CATEGORIAS_FORNECEDOR.map((cat) => ({ value: cat, label: cat })),
  ];

  const statusOptions = [
    { value: 'todos', label: 'Todos os Status' },
    { value: 'ativo', label: 'Apenas Ativos' },
    { value: 'inativo', label: 'Apenas Inativos' },
  ];

  const hasActiveFilters =
    categoria !== FILTRO_TODAS || statusFilter !== 'todos' || search.trim().length > 0;

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.03)]">
      {/* Zona Superior: Identidade & Ações Principais */}
      <div className="p-4 sm:px-6 sm:py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white flex items-center justify-center shadow-sm ring-1 ring-slate-900/10 shrink-0">
            <Building2 className="w-[18px] h-[18px] text-amber-400" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-base sm:text-[19px] font-bold text-slate-900 tracking-tight leading-snug">
                Fornecedores
              </h1>

              {totalCount !== undefined && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200/80 text-[11px] font-semibold text-slate-600 tabular-nums">
                  {hasActiveFilters &&
                  filteredCount !== undefined &&
                  filteredCount !== totalCount
                    ? `${filteredCount} de ${totalCount}`
                    : `${totalCount} ${totalCount === 1 ? 'parceiro' : 'parceiros'}`}
                </span>
              )}
            </div>

            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Cadastre parceiros, acompanhe prazos de entrega e condições comerciais
            </p>
          </div>
        </div>

        {/* Barra de Ações Executivas */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onExportCsv}
            title="Exportar lista de fornecedores para CSV"
            className="h-9 px-3 rounded-lg bg-white hover:bg-slate-50 border border-slate-200/90 text-xs font-semibold text-slate-700 hover:text-slate-900 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Exportar CSV</span>
          </button>

          <button
            type="button"
            onClick={onAddFornecedor}
            className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white text-xs font-semibold shadow-sm shadow-slate-900/15 ring-1 ring-inset ring-white/10 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ml-auto sm:ml-0"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
            <span>Novo Fornecedor</span>
          </button>
        </div>
      </div>

      {/* Zona Inferior Integrada: Busca, Categoria, Status & Visualização */}
      <div className="px-4 py-3 sm:px-6 sm:py-3.5 bg-slate-50/70 border-t border-slate-200/70 rounded-b-2xl flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
        {/* Esquerda: Busca + Categoria + Status */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 min-w-0">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar por nome, CNPJ, contato..."
              aria-label="Buscar fornecedores"
              className="h-9 w-full pl-9 pr-8 bg-white border border-slate-200/90 hover:border-slate-300 focus:border-slate-400 rounded-lg text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-3 focus:ring-slate-900/5 transition-all shadow-2xs"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                title="Limpar busca"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <CustomSelect
            value={categoria}
            onChange={onCategoriaChange}
            options={categoriaOptions}
            ariaLabel="Filtrar fornecedores por categoria"
            className="h-9 py-0 px-3 rounded-lg bg-white hover:bg-slate-50 border-slate-200/90 hover:border-slate-300 font-semibold text-slate-700 w-full sm:w-auto"
            activeColorClass="bg-white border-slate-400 ring-2 ring-slate-900/5 text-slate-900"
          />

          <CustomSelect
            value={statusFilter}
            onChange={(val) => onStatusFilterChange(val as FornecedorStatusFilter)}
            options={statusOptions}
            ariaLabel="Filtrar fornecedores por status"
            className="h-9 py-0 px-3 rounded-lg bg-white hover:bg-slate-50 border-slate-200/90 hover:border-slate-300 font-semibold text-slate-700 w-full sm:w-auto"
            activeColorClass="bg-white border-slate-400 ring-2 ring-slate-900/5 text-slate-900"
          />
        </div>

        {/* Direita: Modo de Visualização */}
        <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
          <div
            className="inline-flex items-center h-9 p-1 rounded-lg bg-slate-200/65 border border-slate-200/80 shrink-0"
            role="group"
            aria-label="Modo de visualização"
          >
            <button
              type="button"
              onClick={() => onViewModeChange('table')}
              title="Visualização em Lista"
              aria-label="Visualização em Lista"
              aria-pressed={viewMode === 'table'}
              className={`h-7 w-7 rounded-md flex items-center justify-center transition-all cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('cards')}
              title="Visualização em Cards"
              aria-label="Visualização em Cards"
              aria-pressed={viewMode === 'cards'}
              className={`h-7 w-7 rounded-md flex items-center justify-center transition-all cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
