'use client';

import type { ReactNode } from 'react';
import { Calendar, Search, X } from 'lucide-react';

interface ProducaoReportShellProps {
  icon?: ReactNode;
  iconClassName?: string;
  title: string;
  subtitle: string;
  dataInicio: string;
  dataFim: string;
  onDataInicioChange: (val: string) => void;
  onDataFimChange: (val: string) => void;
  onDateRangeChange?: (inicio: string, fim: string) => void;
  onRefresh?: () => void;
  onExport?: () => void;
  isRefreshing?: boolean;
  lastUpdatedAt?: Date | null;
  search?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
}

export function ProducaoReportShell({
  title,
  subtitle,
  dataInicio,
  dataFim,
  onDataInicioChange,
  onDataFimChange,
  lastUpdatedAt = null,
  search,
  onSearchChange,
  searchPlaceholder = 'Buscar...',
}: ProducaoReportShellProps) {
  const lastUpdatedLabel = lastUpdatedAt
    ? lastUpdatedAt.toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] space-y-4">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-base sm:text-lg font-bold text-slate-900">
              {title}
            </h1>
            {lastUpdatedLabel && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[11px] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Atualizado às {lastUpdatedLabel}</span>
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
      </div>

      {/* Busca e período */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-3 border-t border-slate-100">
        {onSearchChange ? (
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search ?? ''}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="w-full h-10 pl-10 pr-9 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Limpar busca"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ) : (
          <div className="flex-1" />
        )}

        <div className="inline-flex items-center justify-between sm:justify-start gap-2 h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 shrink-0">
          <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="date"
            value={dataInicio}
            onChange={(e) => onDataInicioChange(e.target.value)}
            aria-label="Data inicial"
            className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
          />
          <span className="text-xs text-slate-400">até</span>
          <input
            type="date"
            value={dataFim}
            onChange={(e) => onDataFimChange(e.target.value)}
            aria-label="Data final"
            className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
}
