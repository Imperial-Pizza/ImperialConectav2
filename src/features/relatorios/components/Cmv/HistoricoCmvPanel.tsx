'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  History,
  RefreshCw,
  Download,
  TrendingUp,
  Percent,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Calendar,
  User,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { estoqueApi } from '@/features/estoque/apis/estoqueApi';
import { formatCurrency, formatPercent } from '@/features/estoque/utils/format';
import { META_CMV } from '@/features/estoque/utils/constants';
import type { CmvFechamentoItem } from '../../types';

function mapFechamento(raw: any): CmvFechamentoItem {
  return {
    id: Number(raw.id),
    periodoTipo: String(raw.periodo_tipo ?? raw.periodoTipo ?? 'mensal'),
    dataInicio: String(raw.data_inicio ?? raw.dataInicio ?? ''),
    dataFim: String(raw.data_fim ?? raw.dataFim ?? ''),
    estoqueInicial: Number(raw.estoque_inicial ?? raw.estoqueInicial ?? 0),
    compras: Number(raw.compras ?? 0),
    estoqueFinal: Number(raw.estoque_final ?? raw.estoqueFinal ?? 0),
    cmvValor: Number(raw.cmv_valor ?? raw.cmvValor ?? 0),
    faturamento: Number(raw.faturamento ?? 0),
    cmvPercentual: Number(raw.cmv_percentual ?? raw.cmvPercentual ?? 0),
    margemValor: Number(raw.margem_valor ?? raw.margemValor ?? 0),
    statusDiagnostico: String(raw.status_diagnostico ?? raw.statusDiagnostico ?? 'otimo'),
    responsavel: String(raw.responsavel ?? 'Sistema'),
    observacoes: raw.observacoes ?? null,
    createdAt: raw.created_at ?? raw.createdAt ?? null,
  };
}

function formatDateBr(iso?: string | null): string {
  if (!iso) return '-';
  const datePart = iso.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return iso;
  const [y, m, d] = datePart.split('-');
  return `${d}/${m}/${y}`;
}

function getStatusBadge(status: string, pct: number) {
  if (pct <= META_CMV.max && status !== 'critico' && status !== 'alerta') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
        <CheckCircle2 className="w-3 h-3" />
        {status === 'baixo' ? 'Abaixo da Meta' : 'Ótimo'}
      </span>
    );
  }
  if (status === 'alerta' || (pct > META_CMV.max && pct <= 32)) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200/80">
        <AlertTriangle className="w-3 h-3" />
        Alerta
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-red-50 text-red-700 border border-red-200/80">
      <ShieldAlert className="w-3 h-3" />
      Crítico
    </span>
  );
}

export function HistoricoCmvPanel() {
  const [items, setItems] = useState<CmvFechamentoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtroPeriodo, setFiltroPeriodo] = useState<string>('todos');

  const carregar = useCallback(async (showToast = false) => {
    setLoading(true);
    try {
      const data = await estoqueApi.listarHistoricoCmv();
      setItems((data || []).map(mapFechamento));
      if (showToast) toast.success('Histórico de fechamentos atualizado.');
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao carregar histórico de CMV.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregar(false);
  }, [carregar]);

  const filtrados = useMemo(() => {
    if (filtroPeriodo === 'todos') return items;
    return items.filter((i) => i.periodoTipo === filtroPeriodo);
  }, [items, filtroPeriodo]);

  const resumo = useMemo(() => {
    if (filtrados.length === 0) {
      return {
        total: 0,
        mediaCmvPct: 0,
        ultimoCmvPct: 0,
        margemTotal: 0,
        faturamentoTotal: 0,
      };
    }
    const somaPct = filtrados.reduce((acc, i) => acc + i.cmvPercentual, 0);
    const margemTotal = filtrados.reduce((acc, i) => acc + i.margemValor, 0);
    const faturamentoTotal = filtrados.reduce((acc, i) => acc + i.faturamento, 0);
    return {
      total: filtrados.length,
      mediaCmvPct: somaPct / filtrados.length,
      ultimoCmvPct: filtrados[0].cmvPercentual,
      margemTotal,
      faturamentoTotal,
    };
  }, [filtrados]);

  // Ordem cronológica para o gráfico (mais antigo -> mais recente)
  const chartItems = useMemo(() => {
    return [...filtrados].slice(0, 12).reverse();
  }, [filtrados]);

  const exportarCsv = () => {
    if (filtrados.length === 0) {
      toast.error('Nenhum fechamento para exportar.');
      return;
    }
    const header = [
      'ID',
      'Período',
      'Data Início',
      'Data Fim',
      'Estoque Inicial',
      'Compras',
      'Estoque Final',
      'CMV (R$)',
      'Faturamento (R$)',
      'CMV (%)',
      'Margem (R$)',
      'Status',
      'Responsável',
      'Observações',
    ];
    const rows = filtrados.map((f) => [
      f.id,
      f.periodoTipo,
      f.dataInicio,
      f.dataFim,
      f.estoqueInicial.toFixed(2),
      f.compras.toFixed(2),
      f.estoqueFinal.toFixed(2),
      f.cmvValor.toFixed(2),
      f.faturamento.toFixed(2),
      f.cmvPercentual.toFixed(2),
      f.margemValor.toFixed(2),
      f.statusDiagnostico,
      `"${(f.responsavel || '').replace(/"/g, '""')}"`,
      `"${(f.observacoes || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `historico-cmv-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV exportado com sucesso.');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="space-y-6"
    >
      {/* Header */}
      <header className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,24,40,0.05)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <History className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-[21px] font-semibold text-slate-900 tracking-tight">
                Histórico de Fechamentos de CMV
              </h1>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200">
                REL-CMV-02
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Evolução dos fechamentos oficiais de CMV comparados à meta ideal de {META_CMV.min}% a {META_CMV.max}%.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={filtroPeriodo}
            onChange={(e) => setFiltroPeriodo(e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-red-500/20"
          >
            <option value="todos">Todos os períodos</option>
            <option value="diario">Diário</option>
            <option value="semanal">Semanal</option>
            <option value="quinzenal">Quinzenal</option>
            <option value="mensal">Mensal</option>
            <option value="trimestral">Trimestral</option>
            <option value="anual">Anual</option>
            <option value="personalizado">Personalizado</option>
          </select>

          <button
            type="button"
            onClick={() => carregar(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </button>

          <button
            type="button"
            onClick={exportarCsv}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
        </div>
      </header>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Fechamentos Registrados</span>
            <Calendar className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{resumo.total}</p>
          <p className="text-[11px] text-slate-500 mt-1">Períodos oficiais salvos</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>CMV % Médio</span>
            <Percent className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">
            {formatPercent(resumo.mediaCmvPct)}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Meta ideal: {META_CMV.min}% – {META_CMV.max}%
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Último CMV %</span>
            <TrendingUp className="w-4 h-4 text-orange-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">
            {formatPercent(resumo.ultimoCmvPct)}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Fechamento mais recente</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Margem Acumulada</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 mt-2">
            {formatCurrency(resumo.margemTotal)}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Faturamento: {formatCurrency(resumo.faturamentoTotal)}
          </p>
        </div>
      </div>

      {/* Gráfico de Evolução CMV% */}
      {chartItems.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Evolução do CMV (%) nos últimos {chartItems.length} fechamentos
              </h2>
              <p className="text-xs text-slate-500">
                Linha tracejada indica o teto da meta ({META_CMV.max}%).
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Dentro da meta
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" /> Alerta (até 32%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-red-500" /> Crítico (&gt; 32%)
              </span>
            </div>
          </div>

          <div className="relative pt-6 pb-2">
            {/* Linha de meta 30% */}
            <div className="grid gap-3 items-end h-44 border-b border-slate-200 pb-2" style={{ gridTemplateColumns: `repeat(${chartItems.length}, minmax(0, 1fr))` }}>
              {chartItems.map((item) => {
                const maxScale = Math.max(45, ...chartItems.map((c) => c.cmvPercentual + 5));
                const heightPct = Math.min(100, Math.max(4, (item.cmvPercentual / maxScale) * 100));
                const barColor =
                  item.cmvPercentual <= META_CMV.max
                    ? 'bg-emerald-500 hover:bg-emerald-600'
                    : item.cmvPercentual <= 32
                      ? 'bg-amber-500 hover:bg-amber-600'
                      : 'bg-red-500 hover:bg-red-600';

                return (
                  <div
                    key={item.id}
                    className="flex flex-col items-center justify-end h-full group"
                    title={`${formatDateBr(item.dataInicio)} a ${formatDateBr(item.dataFim)}: ${formatPercent(item.cmvPercentual)}`}
                  >
                    <span className="text-[10px] font-bold text-slate-700 mb-1">
                      {item.cmvPercentual.toFixed(1)}%
                    </span>
                    <div
                      className={`w-full max-w-[36px] rounded-t-md transition-all ${barColor}`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div
              className="grid gap-3 pt-2"
              style={{ gridTemplateColumns: `repeat(${chartItems.length}, minmax(0, 1fr))` }}
            >
              {chartItems.map((item) => (
                <div key={item.id} className="text-center">
                  <span className="text-[10px] font-semibold text-slate-500 block truncate">
                    {formatDateBr(item.dataFim).slice(0, 5)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Tabela */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Detalhamento dos Fechamentos
          </h2>
          <span className="text-xs font-semibold text-slate-500">
            {filtrados.length} registro(s)
          </span>
        </div>

        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center text-slate-500 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-red-600" />
            <span className="text-xs font-semibold">Carregando histórico de fechamentos...</span>
          </div>
        ) : filtrados.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <History className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">Nenhum fechamento encontrado</p>
            <p className="text-xs text-slate-500">
              Os fechamentos gravados na tela de Apuração de CMV aparecerão aqui.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Período</th>
                  <th className="py-3 px-4">Tipo</th>
                  <th className="py-3 px-4 text-right">Est. Inicial</th>
                  <th className="py-3 px-4 text-right">Compras</th>
                  <th className="py-3 px-4 text-right">Est. Final</th>
                  <th className="py-3 px-4 text-right">CMV (R$)</th>
                  <th className="py-3 px-4 text-right">Faturamento</th>
                  <th className="py-3 px-4 text-right">CMV %</th>
                  <th className="py-3 px-4 text-right">Margem</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Responsável</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtrados.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                      {formatDateBr(f.dataInicio)} – {formatDateBr(f.dataFim)}
                    </td>
                    <td className="py-3 px-4 capitalize text-slate-600">{f.periodoTipo}</td>
                    <td className="py-3 px-4 text-right text-slate-600 whitespace-nowrap">
                      {formatCurrency(f.estoqueInicial)}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-600 whitespace-nowrap">
                      {formatCurrency(f.compras)}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-600 whitespace-nowrap">
                      {formatCurrency(f.estoqueFinal)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900 whitespace-nowrap">
                      {formatCurrency(f.cmvValor)}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-700 whitespace-nowrap">
                      {formatCurrency(f.faturamento)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900 whitespace-nowrap">
                      {formatPercent(f.cmvPercentual)}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-emerald-700 whitespace-nowrap">
                      {formatCurrency(f.margemValor)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {getStatusBadge(f.statusDiagnostico, f.cmvPercentual)}
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <User className="w-3 h-3 text-slate-400" />
                        {f.responsavel || 'Sistema'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </motion.div>
  );
}
