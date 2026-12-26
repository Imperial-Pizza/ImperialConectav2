'use client';

import {
  AlertTriangle,
  CheckCircle2,
  DollarSign,
  Package,
} from 'lucide-react';
import { formatCompactCurrency, formatCurrency } from '../../utils/format';
import type { UseEstoqueReturn } from '../../hooks/useEstoque';

interface EstoqueStatsProps {
  metrics: UseEstoqueReturn['metrics'];
}

const cardBaseClass =
  'group relative bg-white border border-slate-200/80 hover:border-slate-300/90 rounded-2xl p-4 sm:p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.03)] hover:shadow-[0_4px_12px_-2px_rgba(15,23,42,0.06)] transition-all duration-200 flex flex-col justify-between gap-3 min-h-[116px] sm:min-h-[132px] h-full';

export function EstoqueStats({ metrics }: EstoqueStatsProps) {
  const {
    totalInsumos,
    estoqueBaixo,
    estoqueNormal,
    valorTotal,
    categorias,
    percentualAbastecimento,
  } = metrics;

  const temCriticos = estoqueBaixo > 0;
  const abastecimentoBarClass =
    percentualAbastecimento >= 80
      ? 'bg-emerald-500'
      : percentualAbastecimento >= 50
      ? 'bg-amber-500'
      : 'bg-red-500';

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 items-stretch">
      {/* Card 1: Valor Total em Estoque */}
      <div className={cardBaseClass}>
        <div className="flex items-center justify-between gap-2 min-w-0">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 truncate">
            Valor em Estoque
          </span>
          <div className="w-8 h-8 rounded-xl border border-emerald-200/70 bg-emerald-50/80 text-emerald-600 flex items-center justify-center shrink-0">
            <DollarSign className="w-4 h-4" />
          </div>
        </div>

        <div className="space-y-1">
          <p
            className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight tabular-nums truncate"
            title={formatCurrency(valorTotal)}
          >
            {formatCompactCurrency(valorTotal)}
          </p>
          <p className="text-[11px] font-medium text-slate-500 truncate">
            <span className="hidden sm:inline">Custo total armazenado</span>
            <span className="sm:hidden">Custo armazenado</span>
          </p>
        </div>
      </div>

      {/* Card 2: Total de Insumos */}
      <div className={cardBaseClass}>
        <div className="flex items-center justify-between gap-2 min-w-0">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 truncate">
            Total de Insumos
          </span>
          <div className="w-8 h-8 rounded-xl border border-slate-200/80 bg-slate-100/80 text-slate-700 flex items-center justify-center shrink-0">
            <Package className="w-4 h-4" />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight tabular-nums">
              {totalInsumos}
            </span>
            <span className="text-xs font-semibold text-slate-400">
              {totalInsumos === 1 ? 'item' : 'itens'}
            </span>
          </div>
          <p className="text-[11px] font-medium text-slate-500 truncate">
            <span className="hidden sm:inline">
              {categorias} {categorias === 1 ? 'categoria ativa' : 'categorias ativas'} no cardápio
            </span>
            <span className="sm:hidden">
              {categorias} {categorias === 1 ? 'categoria' : 'categorias'}
            </span>
          </p>
        </div>
      </div>

      {/* Card 3: Estoque Crítico / Baixo */}
      <div
        className={`${cardBaseClass} ${
          temCriticos ? 'border-red-200/80 hover:border-red-300/90' : ''
        }`}
      >
        <div className="flex items-center justify-between gap-2 min-w-0">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 truncate">
            Estoque Baixo
          </span>
          <div
            className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${
              temCriticos
                ? 'bg-red-50/90 text-red-600 border-red-200/80'
                : 'bg-slate-100/80 text-slate-400 border-slate-200/80'
            }`}
          >
            <AlertTriangle
              className={`w-4 h-4 ${temCriticos ? 'animate-pulse' : ''}`}
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span
              className={`text-xl sm:text-2xl font-bold tracking-tight tabular-nums ${
                temCriticos ? 'text-red-600' : 'text-slate-900'
              }`}
            >
              {estoqueBaixo}
            </span>
            <span
              className={`text-xs font-semibold truncate ${
                temCriticos ? 'text-red-500' : 'text-slate-400'
              }`}
            >
              {estoqueBaixo === 1 ? 'crítico' : 'críticos'}
            </span>
          </div>
          <p className="text-[11px] font-medium text-slate-500 truncate">
            <span className="hidden sm:inline">
              {temCriticos
                ? 'Necessitam reposição imediata'
                : 'Nenhum insumo em nível crítico'}
            </span>
            <span className="sm:hidden">
              {temCriticos ? 'Repor logo' : 'Nível normal'}
            </span>
          </p>
        </div>
      </div>

      {/* Card 4: Nível de Abastecimento Geral */}
      <div className={cardBaseClass}>
        <div className="flex items-center justify-between gap-2 min-w-0">
          <span
            className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 truncate"
            title="Nível de Abastecimento Geral"
          >
            Abastecimento
          </span>
          <div className="w-8 h-8 rounded-xl border border-blue-200/70 bg-blue-50/80 text-blue-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight tabular-nums">
              {percentualAbastecimento}%
            </span>
            <span className="text-[11px] font-medium text-slate-500 truncate tabular-nums">
              <span className="hidden sm:inline">
                {estoqueNormal} de {totalInsumos} regulares
              </span>
              <span className="sm:hidden">
                {estoqueNormal}/{totalInsumos}
              </span>
            </span>
          </div>

          <div
            className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden"
            role="progressbar"
            aria-valuenow={percentualAbastecimento}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Percentual de abastecimento"
          >
            <div
              className={`h-full rounded-full transition-all duration-500 ${abastecimentoBarClass}`}
              style={{ width: `${Math.min(100, Math.max(0, percentualAbastecimento))}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
