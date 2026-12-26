'use client';

import { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ChevronDown,
  Download,
  FileSpreadsheet,
  FileText,
  LayoutGrid,
  LayoutList,
  Package,
  Plus,
  Search,
  Upload,
  X,
} from 'lucide-react';

import { CATEGORIAS_INSUMO, FILTRO_TODAS } from '../../utils/constants';
import { CustomSelect } from '@/components/ui/CustomSelect';
import type { EstoqueViewMode, InsumoStatusFilter } from '../../types';

interface EstoqueToolbarProps {
  search: string;
  categoria: string;
  statusFilter?: InsumoStatusFilter;
  lowStockCount?: number;
  viewMode: EstoqueViewMode;
  totalCount?: number;
  filteredCount?: number;
  onSearchChange: (value: string) => void;
  onCategoriaChange: (value: string) => void;
  onStatusFilterChange?: (status: InsumoStatusFilter) => void;
  onViewModeChange: (mode: EstoqueViewMode) => void;
  onImport: (file: File) => void;
  onExportCsv: () => void;
  onExportExcel: () => void;
  onAddInsumo: () => void;
}

export function EstoqueToolbar({
  search,
  categoria,
  statusFilter = 'todos',
  lowStockCount = 0,
  viewMode,
  totalCount,
  filteredCount,
  onSearchChange,
  onCategoriaChange,
  onStatusFilterChange,
  onViewModeChange,
  onImport,
  onExportCsv,
  onExportExcel,
  onAddInsumo,
}: EstoqueToolbarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (exportRef.current && !exportRef.current.contains(event.target as Node)) {
        setExportOpen(false);
      }
    }
    if (exportOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [exportOpen]);

  const categoriaOptions = [
    { value: FILTRO_TODAS, label: 'Todas as Categorias' },
    ...CATEGORIAS_INSUMO.map((cat) => ({ value: cat, label: cat })),
  ];

  const hasActiveFilters =
    categoria !== FILTRO_TODAS || statusFilter !== 'todos' || search.trim().length > 0;

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.03)]">
      {/* Input Oculto de Arquivo */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.txt,.xls,.xlsx"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onImport(file);
          e.target.value = '';
        }}
      />

      {/* Zona Superior: Identidade & Ações Principais */}
      <div className="p-4 sm:px-6 sm:py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white flex items-center justify-center shadow-sm ring-1 ring-slate-900/10 shrink-0">
            <Package className="w-[18px] h-[18px] text-amber-400" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-base sm:text-[19px] font-bold text-slate-900 tracking-tight leading-snug">
                Estoque de Insumos
              </h1>

              {totalCount !== undefined && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200/80 text-[11px] font-semibold text-slate-600 tabular-nums">
                  {hasActiveFilters &&
                  filteredCount !== undefined &&
                  filteredCount !== totalCount
                    ? `${filteredCount} de ${totalCount}`
                    : `${totalCount} ${totalCount === 1 ? 'item' : 'itens'}`}
                </span>
              )}
            </div>

            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Gerencie massas, queijos, molhos e custos unitários em tempo real
            </p>
          </div>
        </div>

        {/* Barra de Ações Executivas (Altura unificada h-9, geometria refinada rounded-lg) */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Grupo Utilitário: Importar | Exportar */}
          <div className="inline-flex items-center rounded-lg border border-slate-200/90 bg-white shadow-2xs divide-x divide-slate-200/80">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Importar planilha de insumos (.csv, .xlsx, .txt)"
              className="h-9 px-3 rounded-l-lg bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 hover:text-slate-900 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-slate-500" />
              <span>Importar</span>
            </button>

            <div className="relative" ref={exportRef}>
              <button
                type="button"
                onClick={() => setExportOpen((prev) => !prev)}
                title="Exportar planilha de insumos"
                aria-expanded={exportOpen}
                className="h-9 px-3 rounded-r-lg bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 hover:text-slate-900 transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>Exportar</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${
                    exportOpen ? 'rotate-180 text-slate-700' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {exportOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -4, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.98 }}
                    transition={{ duration: 0.14, ease: 'easeOut' }}
                    className="absolute right-0 mt-1.5 w-52 bg-white border border-slate-200/90 rounded-xl p-1.5 shadow-xl shadow-slate-900/10 z-40 space-y-0.5"
                  >
                    <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Formato de exportação
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onExportExcel();
                        setExportOpen(false);
                      }}
                      className="w-full px-2.5 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <span className="w-6 h-6 rounded-md bg-emerald-50 border border-emerald-200/70 flex items-center justify-center shrink-0">
                        <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                      </span>
                      <span>Planilha Excel (.xls)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onExportCsv();
                        setExportOpen(false);
                      }}
                      className="w-full px-2.5 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <span className="w-6 h-6 rounded-md bg-blue-50 border border-blue-200/70 flex items-center justify-center shrink-0">
                        <FileText className="w-3.5 h-3.5 text-blue-600" />
                      </span>
                      <span>Arquivo CSV (.csv)</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* CTA Principal: Novo Insumo */}
          <button
            type="button"
            onClick={onAddInsumo}
            className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white text-xs font-semibold shadow-sm shadow-slate-900/15 ring-1 ring-inset ring-white/10 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ml-auto sm:ml-0"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
            <span>Novo Insumo</span>
          </button>
        </div>
      </div>

      {/* Zona Inferior Integrada: Busca, Categoria, Nível de Estoque & Visualização */}
      <div className="px-4 py-3 sm:px-6 sm:py-3.5 bg-slate-50/70 border-t border-slate-200/70 rounded-b-2xl flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
        {/* Esquerda: Busca + Categoria */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 min-w-0">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar por nome, código, categoria ou fornecedor..."
              aria-label="Buscar insumos"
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
            ariaLabel="Filtrar por categoria"
            className="h-9 py-0 px-3 rounded-lg bg-white hover:bg-slate-50 border-slate-200/90 hover:border-slate-300 font-semibold text-slate-700 w-full sm:w-auto"
            activeColorClass="bg-white border-slate-400 ring-2 ring-slate-900/5 text-slate-900"
          />
        </div>

        {/* Direita: Filtro de Críticos + Limpar + Modo de Visualização */}
        <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
          {onStatusFilterChange && (
            <button
              type="button"
              onClick={() =>
                onStatusFilterChange(statusFilter === 'critico' ? 'todos' : 'critico')
              }
              aria-pressed={statusFilter === 'critico'}
              title={
                statusFilter === 'critico'
                  ? 'Mostrar todos os insumos'
                  : 'Filtrar apenas insumos em estoque crítico'
              }
              className={`h-9 px-3 rounded-lg border text-xs font-semibold transition-all inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
                statusFilter === 'critico'
                  ? 'bg-red-600 hover:bg-red-700 border-red-600 text-white shadow-sm shadow-red-600/20'
                  : lowStockCount > 0
                  ? 'bg-red-50/90 hover:bg-red-100/80 border-red-200/90 text-red-700'
                  : 'bg-white hover:bg-slate-50 border-slate-200/90 text-slate-600'
              }`}
            >
              <AlertTriangle
                className={`w-3.5 h-3.5 shrink-0 ${
                  statusFilter === 'critico'
                    ? 'text-white'
                    : lowStockCount > 0
                    ? 'text-red-600'
                    : 'text-slate-400'
                }`}
              />
              <span>Críticos</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums leading-none ${
                  statusFilter === 'critico'
                    ? 'bg-white/20 text-white'
                    : lowStockCount > 0
                    ? 'bg-red-100 text-red-700'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {lowStockCount}
              </span>
            </button>
          )}

          {/* Alternador Lista / Grade */}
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
