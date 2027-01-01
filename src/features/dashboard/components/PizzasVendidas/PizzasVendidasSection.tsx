'use client';

import { useCallback, useEffect, useState } from 'react';
import { Flame, Loader2, Pizza, TrendingUp } from 'lucide-react';
import type { CmvPeriodoTipo } from '@/features/estoque/types';
import { producaoApi } from '@/features/producao/apis/producaoApi';
import type { RelatorioRankingResponse } from '@/features/producao/types';
import { CmvDateRangePicker } from '@/features/relatorios/components/Cmv/CmvDateRangePicker';
import { obterLimitesDoMes } from '@/features/relatorios/hooks/useCmv';

function getOperationalTodayIso(): string {
  const now = new Date();
  if (now.getHours() < 6) {
    now.setDate(now.getDate() - 1);
  }
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYearStartIso(): string {
  const now = new Date();
  if (now.getHours() < 6) {
    now.setDate(now.getDate() - 1);
  }
  return `${now.getFullYear()}-01-01`;
}

function shiftIsoDate(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(y, m - 1, d + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate(),
  ).padStart(2, '0')}`;
}

function calcularIntervaloPreset(tipo: CmvPeriodoTipo): { inicio: string; fim: string } {
  const hoje = getOperationalTodayIso();
  switch (tipo) {
    case 'diario':
      return { inicio: hoje, fim: hoje };
    case 'semanal':
      return { inicio: shiftIsoDate(hoje, -6), fim: hoje };
    case 'quinzenal':
      return { inicio: shiftIsoDate(hoje, -14), fim: hoje };
    case 'mensal':
      return { inicio: shiftIsoDate(hoje, -29), fim: hoje };
    case 'trimestral':
      return { inicio: shiftIsoDate(hoje, -89), fim: hoje };
    case 'anual':
      return { inicio: shiftIsoDate(hoje, -364), fim: hoje };
    default:
      return { inicio: hoje, fim: hoje };
  }
}

export function PizzasVendidasSection() {
  const hojeIso = getOperationalTodayIso();
  const anoInicioIso = getYearStartIso();
  const anoAtual = anoInicioIso.slice(0, 4);

  const [periodo, setPeriodo] = useState<CmvPeriodoTipo>('diario');
  const [dataInicio, setDataInicio] = useState<string>(hojeIso);
  const [dataFim, setDataFim] = useState<string>(hojeIso);
  const [mesReferencia, setMesReferencia] = useState<string>('');

  const [dadosPeriodo, setDadosPeriodo] = useState<RelatorioRankingResponse | null>(null);
  const [dadosAnual, setDadosAnual] = useState<RelatorioRankingResponse | null>(null);
  const [loadingPeriodo, setLoadingPeriodo] = useState<boolean>(true);
  const [loadingAnual, setLoadingAnual] = useState<boolean>(true);

  const carregarAnual = useCallback(async () => {
    try {
      setLoadingAnual(true);
      const res = await producaoApi.relatorioRanking(anoInicioIso, hojeIso);
      setDadosAnual(res);
    } catch {
      // Mantém estado vazio silenciosamente no dashboard
    } finally {
      setLoadingAnual(false);
    }
  }, [anoInicioIso, hojeIso]);

  const carregarPeriodo = useCallback(async () => {
    try {
      setLoadingPeriodo(true);
      const res = await producaoApi.relatorioRanking(dataInicio, dataFim);
      setDadosPeriodo(res);
    } catch {
      // Mantém estado vazio silenciosamente no dashboard
    } finally {
      setLoadingPeriodo(false);
    }
  }, [dataInicio, dataFim]);

  useEffect(() => {
    void carregarAnual();
  }, [carregarAnual]);

  useEffect(() => {
    void carregarPeriodo();
  }, [carregarPeriodo]);

  const handleSelectPreset = useCallback((tipo: CmvPeriodoTipo) => {
    const { inicio, fim } = calcularIntervaloPreset(tipo);
    setPeriodo(tipo);
    setMesReferencia('');
    setDataInicio(inicio);
    setDataFim(fim);
  }, []);

  const handleSelectMes = useCallback((anoMes: string) => {
    const limites = obterLimitesDoMes(anoMes);
    setPeriodo('personalizado');
    setMesReferencia(anoMes);
    setDataInicio(limites.inicio);
    setDataFim(limites.fim);
  }, []);

  const handleNavegarMes = useCallback(
    (delta: number) => {
      const base = mesReferencia || dataFim.slice(0, 7);
      const [anoStr, mesStr] = base.split('-');
      const ref = new Date(Number(anoStr), Number(mesStr) - 1 + delta, 1);
      const novoAnoMes = `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, '0')}`;
      handleSelectMes(novoAnoMes);
    },
    [mesReferencia, dataFim, handleSelectMes],
  );

  const handleApplyRange = useCallback((inicio: string, fim: string) => {
    setPeriodo('personalizado');
    setMesReferencia('');
    setDataInicio(inicio);
    setDataFim(fim);
  }, []);

  return (
    <section
      aria-label="Pizzas vendidas"
      className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-5"
    >
      {/* Cabeçalho + Calendário Padrão do Sistema */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-2xl bg-red-50 text-red-600 border border-red-200/70 flex items-center justify-center shrink-0">
            <Pizza className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-lg font-black tracking-tight text-slate-900">
              Pizzas Vendidas
            </h2>
            <p className="text-xs font-medium text-slate-500">
              Acompanhamento do período selecionado e acumulado anual de {anoAtual}
            </p>
          </div>
        </div>

        <CmvDateRangePicker
          periodo={periodo}
          dataInicio={dataInicio}
          dataFim={dataFim}
          mesReferencia={mesReferencia}
          valoresDataInicio={dataInicio}
          valoresDataFim={dataFim}
          onSelectPreset={handleSelectPreset}
          onSelectMes={handleSelectMes}
          onNavegarMes={handleNavegarMes}
          onApplyRange={handleApplyRange}
        />
      </div>

      {/* Cards: Período Selecionado + Acumulado Anual (sempre visível) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Período Selecionado */}
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-5 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              No Período Selecionado
            </span>
            {loadingPeriodo ? (
              <div className="py-2">
                <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
              </div>
            ) : (
              <>
                <p className="text-3xl sm:text-4xl font-black text-slate-900 tabular-nums leading-none">
                  {dadosPeriodo?.totais.pizzasEquivalentes ?? 0}
                  <span className="text-sm font-bold text-slate-400 ml-1.5">pizzas eq.</span>
                </p>
                <p className="text-xs text-slate-500 tabular-nums pt-1">
                  <strong className="text-slate-700">
                    {dadosPeriodo?.totais.comandas ?? 0}
                  </strong>{' '}
                  comandas ·{' '}
                  <strong className="text-slate-700">
                    {dadosPeriodo?.totais.pizzasBase ?? 0}
                  </strong>{' '}
                  pizzas base
                </p>
              </>
            )}
          </div>

          <span className="w-12 h-12 rounded-2xl bg-white border border-slate-200/80 text-emerald-600 flex items-center justify-center shrink-0 shadow-2xs">
            <Flame className="w-5 h-5" />
          </span>
        </div>

        {/* Acumulado Anual (sempre visível) */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
              Acumulado Anual ({anoAtual})
            </span>
            {loadingAnual ? (
              <div className="py-2">
                <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
              </div>
            ) : (
              <>
                <p className="text-3xl sm:text-4xl font-black text-blue-700 tabular-nums leading-none">
                  {dadosAnual?.totais.pizzasEquivalentes ?? 0}
                  <span className="text-sm font-bold text-blue-400 ml-1.5">pizzas eq.</span>
                </p>
                <p className="text-xs text-slate-500 tabular-nums pt-1">
                  <strong className="text-slate-700">
                    {dadosAnual?.totais.comandas ?? 0}
                  </strong>{' '}
                  comandas no ano ·{' '}
                  <strong className="text-slate-700">
                    {dadosAnual?.totais.pizzasBase ?? 0}
                  </strong>{' '}
                  pizzas base
                </p>
              </>
            )}
          </div>

          <span className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200/70 text-blue-600 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </span>
        </div>
      </div>
    </section>
  );
}
