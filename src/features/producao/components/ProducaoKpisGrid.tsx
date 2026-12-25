'use client';

import {
  FileText,
  Heart,
  Pizza,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { ComandaStatus, MetricasProducao } from '../types';

interface ProducaoKpisGridProps {
  metricas: MetricasProducao;
  activeStatusFiltro: ComandaStatus | 'todos';
  onFilterByStatus?: (status: ComandaStatus | 'todos') => void;
}

interface KpiItemConfig {
  key: keyof MetricasProducao;
  label: string;
  icon: typeof FileText;
  iconBoxClass: string;
  filterStatus?: ComandaStatus | 'todos';
  activeRingClass?: string;
}

const KPI_ITEMS: KpiItemConfig[] = [
  {
    key: 'totalComandas',
    label: 'COMANDAS',
    icon: FileText,
    iconBoxClass: 'bg-blue-50 text-blue-600 border-blue-200/70',
    filterStatus: 'todos',
    activeRingClass: 'ring-2 ring-blue-500/40 border-blue-300',
  },
  {
    key: 'totalPizzas',
    label: 'PIZZAS',
    icon: Pizza,
    iconBoxClass: 'bg-emerald-50 text-emerald-600 border-emerald-200/70',
  },
  {
    key: 'vulcao',
    label: 'VULCÃO',
    icon: Zap,
    iconBoxClass: 'bg-purple-50 text-purple-600 border-purple-200/70',
  },
  {
    key: 'esfirras',
    label: 'ESFIRRAS',
    icon: Sparkles,
    iconBoxClass: 'bg-amber-50 text-amber-600 border-amber-200/70',
  },
  {
    key: 'doces',
    label: 'DOCES',
    icon: Heart,
    iconBoxClass: 'bg-rose-50 text-rose-600 border-rose-200/70',
  },
];

export function ProducaoKpisGrid({
  metricas,
  activeStatusFiltro,
  onFilterByStatus,
}: ProducaoKpisGridProps) {
  return (
    <section
      aria-label="Indicadores da produção"
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3"
    >
      {KPI_ITEMS.map(({ key, label, icon: Icon, iconBoxClass, filterStatus, activeRingClass }) => {
        const rawValue = metricas[key];
        const formatted = Number.isInteger(rawValue)
          ? rawValue
          : Number(rawValue.toFixed(1));

        const isInteractive = Boolean(filterStatus && onFilterByStatus);
        const isActive = Boolean(filterStatus && activeStatusFiltro === filterStatus && filterStatus !== 'todos');
        const hasAlertHighlight =
          (key === 'noForno' && rawValue > 0) || (key === 'erros' && rawValue > 0);

        return (
          <button
            key={key}
            type="button"
            disabled={!isInteractive}
            onClick={() => isInteractive && filterStatus && onFilterByStatus?.(filterStatus)}
            className={`text-left bg-white rounded-2xl border p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)] flex flex-col justify-between gap-2.5 transition-all ${
              isActive && activeRingClass
                ? activeRingClass
                : hasAlertHighlight && key === 'erros'
                  ? 'border-red-200 bg-red-50/20'
                  : hasAlertHighlight && key === 'noForno'
                    ? 'border-orange-200 bg-orange-50/20'
                    : 'border-slate-200/80'
            } ${
              isInteractive
                ? 'cursor-pointer hover:shadow-md hover:-translate-y-0.5 active:translate-y-0'
                : 'cursor-default'
            }`}
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 truncate">
                {label}
              </span>
              <span
                className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${iconBoxClass}`}
              >
                <Icon className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums tracking-tight leading-none">
              {formatted}
            </p>
          </button>
        );
      })}
    </section>
  );
}
