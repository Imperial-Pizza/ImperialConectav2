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
  MinusCircle,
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

function getStatusBadge(status: string, pct: number, faturamento: number) {
  if (faturamento <= 0) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200/80">
        <MinusCircle className="w-3.5 h-3.5 text-slate-400" />
        Sem faturamento
      </span>
    );
  }
  if (pct <= META_CMV.max && status !== 'critico' && status !== 'alerta') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
        <CheckCircle2 className="w-3.5 h-3.5" />
        {status === 'baixo' ? 'Abaixo da Meta' : 'Ótimo'}
      </span>
    );
  }
  if (status === 'alerta' || (pct > META_CMV.max && pct <= 32)) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200/80">
        <AlertTriangle className="w-3.5 h-3.5" />
        Alerta
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-red-50 text-red-700 border border-red-200/80">
      <ShieldAlert className="w-3.5 h-3.5" />
      Crítico
    </span>
  );
}

const statCardClass =
  'group relative bg-white border border-slate-200/80 hover:border-slate-300/90 rounded-2xl p-4 sm:p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.03)] hover:shadow-[0_4px_12px_-2px_rgba(15,23,42,0.06)] transition-all duration-200 flex flex-col justify-between gap-3 min-h-[116px] sm:min-h-[128px] h-full';

export function HistoricoCmvPanel() {
  const [items, setItems] = useState<CmvFechamentoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtroJanela, setFiltroJanela] = useState<
    'todos' | '30d' | '90d' | 'ano' | 'personalizado'
  >('todos');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');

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
    if (filtroJanela === 'todos') return items;

    const hoje = new Date();
    const toIso = (d: Date) => d.toISOString().slice(0, 10);

    if (filtroJanela === '30d' || filtroJanela === '90d') {
      const dias = filtroJanela === '30d' ? 30 : 90;
      const limite = new Date(hoje);
      limite.setDate(limite.getDate() - dias);
      const limiteIso = toIso(limite);
      return items.filter((i) => i.dataFim >= limiteIso);
    }

    if (filtroJanela === 'ano') {
      const inicioAno = `${hoje.getFullYear()}-01-01`;
      return items.filter((i) => i.dataFim >= inicioAno);
    }

    return items.filter((i) => {
      if (dataInicio && i.dataFim < dataInicio) return false;
      if (dataFim && i.dataInicio > dataFim) return false;
      return true;
    });
  }, [items, filtroJanela, dataInicio, dataFim]);

  const resumo = useMemo(() => {
    if (filtrados.length === 0) {
      return {
        total: 0,
        comFaturamento: 0,
        mediaCmvPct: 0,
        ultimoCmvPct: 0,
        margemTotal: 0,
        faturamentoTotal: 0,
      };
    }
    const validos = filtrados.filter((i) => i.faturamento > 0);
    const somaPct = validos.reduce((acc, i) => acc + i.cmvPercentual, 0);
    const margemTotal = filtrados.reduce((acc, i) => acc + i.margemValor, 0);
    const faturamentoTotal = filtrados.reduce((acc, i) => acc + i.faturamento, 0);
    return {
      total: filtrados.length,
      comFaturamento: validos.length,
      mediaCmvPct: validos.length > 0 ? somaPct / validos.length : 0,
      ultimoCmvPct: filtrados[0].cmvPercentual,
      margemTotal,
      faturamentoTotal,
    };
  }, [filtrados]);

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
      f.faturamento <= 0 ? 'sem_faturamento' : f.statusDiagnostico,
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
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Header Padrão Estoque */}
      <header className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200/70 text-amber-600 flex items-center justify-center shrink-0">
            <History className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                Histórico de Fechamentos de CMV
              </h1>
              <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200/80">
                REL-CMV-02
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Evolução do CMV% (CMV ÷ Faturamento) comparado à meta ideal de {META_CMV.min}% a{' '}
              {META_CMV.max}%.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={filtroJanela}
            onChange={(e) =>
              setFiltroJanela(
                e.target.value as 'todos' | '30d' | '90d' | 'ano' | 'personalizado'
              )
            }
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-red-500/20 cursor-pointer"
          >
            <option value="todos">Todos os períodos</option>
            <option value="30d">Últimos 30 dias</option>
            <option value="90d">Últimos 90 dias</option>
            <option value="ano">Este ano</option>
            <option value="personalizado">Personalizado</option>
          </select>

          {filtroJanela === 'personalizado' && (
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
                title="Data inicial"
                className="h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-red-500/20"
              />
              <span className="text-xs text-slate-400 font-medium">até</span>
              <input
                type="date"
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
                title="Data final"
                className="h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-red-500/20"
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => carregar(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </button>

          <button
            type="button"
            onClick={exportarCsv}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
        </div>
      </header>

      {/* KPIs Padrão EstoqueStats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 items-stretch">
        <div className={statCardClass}>
          <div className="flex items-center justify-between gap-2 min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 truncate">
              Fechamentos
            </span>
            <div className="w-8 h-8 rounded-xl border border-slate-200/80 bg-slate-100/80 text-slate-700 flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight tabular-nums">
              {resumo.total}
            </p>
            <p className="text-[11px] font-medium text-slate-500 truncate">
              {resumo.comFaturamento} com faturamento
            </p>
          </div>
        </div>

        <div className={statCardClass}>
          <div className="flex items-center justify-between gap-2 min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 truncate">
              CMV % Médio
            </span>
            <div className="w-8 h-8 rounded-xl border border-amber-200/70 bg-amber-50/80 text-amber-600 flex items-center justify-center shrink-0">
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight tabular-nums">
              {formatPercent(resumo.mediaCmvPct)}
            </p>
            <p className="text-[11px] font-medium text-slate-500 truncate">
              Meta: {META_CMV.min}% – {META_CMV.max}%
            </p>
          </div>
        </div>

        <div className={statCardClass}>
          <div className="flex items-center justify-between gap-2 min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 truncate">
              Último CMV %
            </span>
            <div className="w-8 h-8 rounded-xl border border-orange-200/70 bg-orange-50/80 text-orange-600 flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight tabular-nums">
              {formatPercent(resumo.ultimoCmvPct)}
            </p>
            <p className="text-[11px] font-medium text-slate-500 truncate">
              Fechamento mais recente
            </p>
          </div>
        </div>

        <div className={statCardClass}>
          <div className="flex items-center justify-between gap-2 min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 truncate">
              Margem Acumulada
            </span>
            <div
              className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${
                resumo.margemTotal >= 0
                  ? 'border-emerald-200/70 bg-emerald-50/80 text-emerald-600'
                  : 'border-red-200/70 bg-red-50/80 text-red-600'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="space-y-1">
            <p
              className={`text-xl sm:text-2xl font-bold tracking-tight tabular-nums truncate ${
                resumo.margemTotal >= 0 ? 'text-emerald-700' : 'text-red-600'
              }`}
              title={formatCurrency(resumo.margemTotal)}
            >
              {formatCurrency(resumo.margemTotal)}
            </p>
            <p className="text-[11px] font-medium text-slate-500 truncate">
              Faturamento: {formatCurrency(resumo.faturamentoTotal)}
            </p>
          </div>
        </div>
      </div>

      {/* Gráfico de Evolução CMV% */}
      {chartItems.length > 0 && (
        <section className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 className="text-sm font-black text-slate-900">
                Evolução do CMV (%) — últimos {chartItems.length} fechamento(s)
              </h2>
              <p className="text-xs text-slate-500">
                Compara o CMV% de cada fechamento com a faixa ideal ({META_CMV.min}% a {META_CMV.max}%).
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-bold text-slate-600">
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

          <div className="relative pt-4 pb-1">
            <div
              className="grid gap-3 items-end h-40 border-b border-slate-200 pb-2"
              style={{ gridTemplateColumns: `repeat(${chartItems.length}, minmax(0, 1fr))` }}
            >
              {chartItems.map((item) => {
                const maxScale = Math.max(45, ...chartItems.map((c) => c.cmvPercentual + 5));
                const heightPct = Math.min(
                  100,
                  Math.max(4, (item.cmvPercentual / maxScale) * 100)
                );
                const barColor =
                  item.faturamento <= 0
                    ? 'bg-slate-300 hover:bg-slate-400'
                    : item.cmvPercentual <= META_CMV.max
                      ? 'bg-emerald-500 hover:bg-emerald-600'
                      : item.cmvPercentual <= 32
                        ? 'bg-amber-500 hover:bg-amber-600'
                        : 'bg-red-500 hover:bg-red-600';

                return (
                  <div
                    key={item.id}
                    className="flex flex-col items-center justify-end h-full"
                    title={`${formatDateBr(item.dataInicio)} a ${formatDateBr(item.dataFim)}: ${formatPercent(item.cmvPercentual)}`}
                  >
                    <span className="text-[10px] font-bold text-slate-700 mb-1 tabular-nums">
                      {item.cmvPercentual.toFixed(1)}%
                    </span>
                    <div
                      className={`w-full max-w-[36px] rounded-t-lg transition-all ${barColor}`}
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

      {/* Lista de Fechamentos no padrão de cards em linha do Estoque */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-black text-slate-900">Detalhamento dos Fechamentos</h2>
          <span className="text-xs font-semibold text-slate-500">
            {filtrados.length} registro(s)
          </span>
        </div>

        {loading ? (
          <div className="bg-white border border-slate-200/90 rounded-3xl p-12 flex flex-col items-center justify-center text-slate-500 gap-2 shadow-xs">
            <Loader2 className="w-6 h-6 animate-spin text-red-600" />
            <span className="text-xs font-semibold">Carregando histórico de fechamentos...</span>
          </div>
        ) : filtrados.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-200 rounded-3xl p-12 text-center space-y-2">
            <History className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">Nenhum fechamento encontrado</p>
            <p className="text-xs text-slate-500">
              Os fechamentos gravados na tela de Apuração de CMV aparecerão aqui.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtrados.map((f) => {
              const margemPositiva = f.margemValor >= 0;
              return (
                <article
                  key={f.id}
                  className="bg-white border border-slate-200/90 hover:border-slate-300 rounded-2xl p-4 sm:p-5 shadow-xs hover:shadow-sm transition-all space-y-4"
                >
                  {/* Linha superior: Período + Badges */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-slate-900 text-white font-black text-xs flex items-center justify-center shrink-0">
                        #{f.id}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-black text-slate-900">
                            {formatDateBr(f.dataInicio)} – {formatDateBr(f.dataFim)}
                          </h3>
                          <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200/80">
                            {f.periodoTipo}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                          <User className="w-3 h-3 text-slate-400" />
                          <span>Responsável: {f.responsavel || 'Sistema'}</span>
                        </p>
                      </div>
                    </div>

                    {getStatusBadge(f.statusDiagnostico, f.cmvPercentual, f.faturamento)}
                  </div>

                  {/* Grid de Valores Financeiros */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 pt-3 border-t border-slate-100">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Est. Inicial
                      </span>
                      <span className="text-xs font-bold text-slate-700 tabular-nums">
                        {formatCurrency(f.estoqueInicial)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Compras
                      </span>
                      <span className="text-xs font-bold text-slate-700 tabular-nums">
                        {formatCurrency(f.compras)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Est. Final
                      </span>
                      <span className="text-xs font-bold text-slate-700 tabular-nums">
                        {formatCurrency(f.estoqueFinal)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        CMV (R$)
                      </span>
                      <span className="text-xs font-black text-slate-900 tabular-nums">
                        {formatCurrency(f.cmvValor)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Faturamento
                      </span>
                      <span className="text-xs font-bold text-slate-700 tabular-nums">
                        {formatCurrency(f.faturamento)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        CMV %
                      </span>
                      <span className="text-xs font-black text-slate-900 tabular-nums">
                        {formatPercent(f.cmvPercentual)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Margem
                      </span>
                      <span
                        className={`text-xs font-black tabular-nums ${
                          margemPositiva ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {formatCurrency(f.margemValor)}
                      </span>
                    </div>
                  </div>

                  {f.observacoes && (
                    <p className="text-[11px] text-slate-500 bg-slate-50/80 border border-slate-100 rounded-xl px-3 py-2">
                      <span className="font-bold text-slate-600">Obs.:</span> {f.observacoes}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </motion.div>
  );
}
