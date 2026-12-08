'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ArrowRight,
  Check,
  Sparkles,
} from 'lucide-react';
import { formatarDataBrCurta, obterLimitesDoMes } from '../../hooks/useCmv';
import type { CmvPeriodoTipo } from '../../types';

const MESES_NOMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const MESES_CURTOS = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function calcularDias(inicio: string, fim: string): number {
  if (!inicio || !fim) return 0;
  const [y1, m1, d1] = inicio.split('-').map(Number);
  const [y2, m2, d2] = fim.split('-').map(Number);
  const dt1 = new Date(y1, m1 - 1, d1);
  const dt2 = new Date(y2, m2 - 1, d2);
  const diff = Math.round((dt2.getTime() - dt1.getTime()) / (1000 * 60 * 60 * 24));
  return diff >= 0 ? diff + 1 : 0;
}

function formatarMesCurtoLabel(anoMes: string): string {
  if (!/^\d{4}-\d{2}$/.test(anoMes)) return 'Por Mês';
  const [ano, mes] = anoMes.split('-').map(Number);
  return `${MESES_CURTOS[mes - 1]} ${ano}`;
}

interface CmvDateRangePickerProps {
  periodo: CmvPeriodoTipo;
  dataInicio: string;
  dataFim: string;
  mesReferencia: string;
  valoresDataInicio?: string;
  valoresDataFim?: string;
  onSelectPreset: (tipo: CmvPeriodoTipo) => void;
  onSelectMes: (anoMes: string) => void;
  onNavegarMes: (delta: number) => void;
  onApplyRange: (inicio: string, fim: string) => void;
}

export function CmvDateRangePicker({
  periodo,
  dataInicio,
  dataFim,
  mesReferencia,
  valoresDataInicio,
  valoresDataFim,
  onSelectPreset,
  onSelectMes,
  onNavegarMes,
  onApplyRange,
}: CmvDateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [aba, setAba] = useState<'calendario' | 'meses'>('calendario');
  const containerRef = useRef<HTMLDivElement>(null);

  const hoje = useMemo(() => new Date(), []);
  const hojeIso = useMemo(() => toIsoDate(hoje), [hoje]);
  const anoMesAtual = `${hoje.getFullYear()}-${pad2(hoje.getMonth() + 1)}`;

  // Estados internos de rascunho no calendário
  const [draftInicio, setDraftInicio] = useState<string>(dataInicio);
  const [draftFim, setDraftFim] = useState<string>(dataFim);
  const [selecionandoFim, setSelecionandoFim] = useState<boolean>(false);
  const [hoverDate, setHoverDate] = useState<string | null>(null);

  // Mês exibido na grade do calendário e ano exibido na grade de meses
  const [calAno, setCalAno] = useState<number>(() => {
    const [y] = (dataFim || hojeIso).split('-').map(Number);
    return y || hoje.getFullYear();
  });
  const [calMes, setCalMes] = useState<number>(() => {
    const [, m] = (dataFim || hojeIso).split('-').map(Number);
    return (m || hoje.getMonth() + 1) - 1;
  });
  const [gridAno, setGridAno] = useState<number>(() => hoje.getFullYear());

  // Sincroniza rascunho ao abrir
  const abrirPopover = (modoInicial: 'calendario' | 'meses') => {
    const ini = periodo === 'personalizado' ? dataInicio : valoresDataInicio || dataInicio;
    const fim = periodo === 'personalizado' ? dataFim : valoresDataFim || dataFim;
    setDraftInicio(ini);
    setDraftFim(fim);
    setSelecionandoFim(false);
    setHoverDate(null);

    if (fim && /^\d{4}-\d{2}-\d{2}$/.test(fim)) {
      const [y, m] = fim.split('-').map(Number);
      setCalAno(y);
      setCalMes(m - 1);
      setGridAno(y);
    }
    setAba(modoInicial);
    setOpen(true);
  };

  useEffect(() => {
    function handleOutside(e: MouseEvent | TouchEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    if (open) {
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('touchstart', handleOutside);
      document.addEventListener('keydown', handleEsc);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  // Atalhos laterais
  const atalhosMeses = useMemo(() => {
    const lista: { label: string; sub: string; anoMes: string }[] = [];
    for (let i = 0; i < 4; i++) {
      const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
      lista.push({
        label: i === 0 ? 'Este mês' : i === 1 ? 'Mês passado' : `${MESES_NOMES[d.getMonth()]}`,
        sub: `${MESES_CURTOS[d.getMonth()]}/${String(d.getFullYear()).slice(-2)}`,
        anoMes: ym,
      });
    }
    return lista;
  }, [hoje]);

  // Geração dos dias do mês exibido no calendário
  const diasCalendario = useMemo(() => {
    const primeiroDiaSemana = new Date(calAno, calMes, 1).getDay();
    const totalDiasMes = new Date(calAno, calMes + 1, 0).getDate();
    const totalDiasMesAnterior = new Date(calAno, calMes, 0).getDate();

    const celulas: { iso: string; dia: number; mesAtual: boolean }[] = [];

    // Dias finais do mês anterior
    for (let i = primeiroDiaSemana - 1; i >= 0; i--) {
      const d = totalDiasMesAnterior - i;
      const dt = new Date(calAno, calMes - 1, d);
      celulas.push({ iso: toIsoDate(dt), dia: d, mesAtual: false });
    }

    // Dias do mês atual
    for (let d = 1; d <= totalDiasMes; d++) {
      const dt = new Date(calAno, calMes, d);
      celulas.push({ iso: toIsoDate(dt), dia: d, mesAtual: true });
    }

    // Completar múltiplo de 7 (até 42 células para altura estável)
    let proxDia = 1;
    while (celulas.length < 42) {
      const dt = new Date(calAno, calMes + 1, proxDia++);
      celulas.push({ iso: toIsoDate(dt), dia: dt.getDate(), mesAtual: false });
    }

    return celulas;
  }, [calAno, calMes]);

  const mudarMesCalendario = (delta: number) => {
    const novo = new Date(calAno, calMes + delta, 1);
    setCalAno(novo.getFullYear());
    setCalMes(novo.getMonth());
  };

  const handleDayClick = (iso: string) => {
    if (!selecionandoFim) {
      setDraftInicio(iso);
      setDraftFim(iso);
      setSelecionandoFim(true);
    } else {
      if (iso < draftInicio) {
        setDraftFim(draftInicio);
        setDraftInicio(iso);
      } else {
        setDraftFim(iso);
      }
      setSelecionandoFim(false);
      setHoverDate(null);
    }
  };

  // Intervalo efetivo para highlight (considerando hover durante o 2º clique)
  const rangeVisual = useMemo(() => {
    if (selecionandoFim && hoverDate) {
      return hoverDate < draftInicio
        ? { ini: hoverDate, fim: draftInicio }
        : { ini: draftInicio, fim: hoverDate };
    }
    return { ini: draftInicio, fim: draftFim };
  }, [draftInicio, draftFim, selecionandoFim, hoverDate]);

  const diasSelecionadosDraft = calcularDias(rangeVisual.ini, rangeVisual.fim);

  const isMesSelecionadoAtivo = periodo === 'personalizado' && Boolean(mesReferencia);
  const isCustomRangeAtivo = periodo === 'personalizado' && !mesReferencia;

  const dataExibidaIni =
    periodo === 'personalizado' ? dataInicio : valoresDataInicio || dataInicio;
  const dataExibidaFim =
    periodo === 'personalizado' ? dataFim : valoresDataFim || dataFim;

  const podeAvancarMes =
    !mesReferencia || mesReferencia < anoMesAtual;

  return (
    <div ref={containerRef} className="relative z-30 w-full xl:w-auto flex items-center gap-2 flex-wrap sm:flex-nowrap">
      {/* 1. Controle compacto de Navegação Rápida por Mês */}
      <div
        className={`inline-flex items-center rounded-xl border p-0.5 transition-all shadow-2xs ${
          isMesSelecionadoAtivo
            ? 'bg-slate-900 border-slate-900 text-white shadow-sm'
            : 'bg-white border-slate-200/90 text-slate-700 hover:border-slate-300'
        }`}
      >
        <button
          type="button"
          onClick={() => onNavegarMes(-1)}
          title="Ver mês anterior"
          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
            isMesSelecionadoAtivo
              ? 'hover:bg-slate-800 text-slate-300 hover:text-white'
              : 'hover:bg-slate-100 text-slate-500 hover:text-slate-900'
          }`}
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => (open && aba === 'meses' ? setOpen(false) : abrirPopover('meses'))}
          className={`px-2.5 py-1 text-xs font-bold flex items-center gap-1.5 cursor-pointer rounded-lg transition-colors ${
            isMesSelecionadoAtivo
              ? 'text-white hover:bg-slate-800'
              : 'text-slate-700 hover:bg-slate-50'
          }`}
          title="Selecionar um mês específico para apurar o CMV"
        >
          <span>
            {isMesSelecionadoAtivo
              ? formatarMesCurtoLabel(mesReferencia)
              : 'Por Mês'}
          </span>
          <ChevronDown
            className={`w-3 h-3 transition-transform ${
              open && aba === 'meses' ? 'rotate-180' : ''
            } ${isMesSelecionadoAtivo ? 'text-slate-400' : 'text-slate-400'}`}
          />
        </button>

        <button
          type="button"
          onClick={() => podeAvancarMes && onNavegarMes(1)}
          disabled={!podeAvancarMes}
          title="Próximo mês"
          className={`p-1.5 rounded-lg transition-colors ${
            !podeAvancarMes
              ? 'opacity-30 cursor-not-allowed'
              : isMesSelecionadoAtivo
              ? 'hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer'
              : 'hover:bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer'
          }`}
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 2. Botão de Intervalo de Datas (Abre Calendário Interativo) */}
      <button
        type="button"
        onClick={() => (open && aba === 'calendario' ? setOpen(false) : abrirPopover('calendario'))}
        className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer shadow-2xs ${
          isCustomRangeAtivo
            ? 'bg-slate-900 border-slate-900 text-white shadow-sm'
            : 'bg-white hover:bg-slate-50 border-slate-200/90 hover:border-slate-300 text-slate-700'
        }`}
        title="Escolher intervalo personalizado (de que data até que data)"
      >
        <CalendarIcon
          className={`w-3.5 h-3.5 shrink-0 ${
            isCustomRangeAtivo ? 'text-red-400' : 'text-red-600'
          }`}
        />
        <span className="font-mono text-[11px] tracking-tight">
          {dataExibidaIni && dataExibidaFim
            ? `${formatarDataBrCurta(dataExibidaIni)} — ${formatarDataBrCurta(dataExibidaFim)}`
            : 'Personalizar datas'}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform ${
            open && aba === 'calendario' ? 'rotate-180' : ''
          } ${isCustomRangeAtivo ? 'text-slate-400' : 'text-slate-400'}`}
        />
      </button>

      {/* Popover Flutuante Moderno */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="absolute left-0 xl:left-auto xl:right-0 top-full mt-2 w-full sm:w-[520px] md:max-lg:w-full max-w-[calc(100vw-2rem)] bg-white border border-slate-200/90 rounded-3xl shadow-2xl shadow-slate-950/15 z-50 overflow-hidden"
          >
            <div className="flex flex-col sm:flex-row md:max-lg:flex-col lg:flex-row">
              {/* Coluna Esquerda: Atalhos Inteligentes */}
              <div className="sm:w-44 md:max-lg:w-full lg:w-44 bg-slate-50/90 border-b sm:border-b-0 sm:border-r md:max-lg:border-b md:max-lg:border-r-0 lg:border-b-0 lg:border-r border-slate-100 p-3 flex flex-col justify-between gap-2">
                <div className="space-y-1">
                  <p className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Meses Recentes
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-1 md:max-lg:grid-cols-2 lg:grid-cols-1 gap-1">
                    {atalhosMeses.map((m) => {
                      const ativo = periodo === 'personalizado' && mesReferencia === m.anoMes;
                      return (
                        <button
                          key={m.anoMes}
                          type="button"
                          onClick={() => {
                            onSelectMes(m.anoMes);
                            setOpen(false);
                          }}
                          className={`w-full px-2.5 py-2 rounded-xl text-left text-xs transition-all cursor-pointer flex items-center justify-between gap-1 ${
                            ativo
                              ? 'bg-slate-900 text-white font-bold shadow-xs'
                              : 'text-slate-700 hover:bg-white hover:shadow-2xs font-semibold'
                          }`}
                        >
                          <span className="truncate">{m.label}</span>
                          <span
                            className={`text-[10px] font-mono ${
                              ativo ? 'text-red-300' : 'text-slate-400'
                            }`}
                          >
                            {m.sub}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="hidden sm:max-md:block lg:block pt-2 border-t border-slate-200/70 space-y-1">
                  <p className="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Janelas Rápidas
                  </p>
                  {(
                    [
                      { tipo: 'semanal', label: 'Últimos 7 dias' },
                      { tipo: 'quinzenal', label: 'Últimos 15 dias' },
                      { tipo: 'mensal', label: 'Últimos 30 dias' },
                    ] as const
                  ).map((j) => (
                    <button
                      key={j.tipo}
                      type="button"
                      onClick={() => {
                        onSelectPreset(j.tipo);
                        setOpen(false);
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-xl text-left text-xs transition-colors cursor-pointer flex items-center justify-between ${
                        periodo === j.tipo
                          ? 'bg-red-50 text-red-700 font-bold'
                          : 'text-slate-600 hover:bg-white font-medium'
                      }`}
                    >
                      <span>{j.label}</span>
                      {periodo === j.tipo && <Check className="w-3 h-3 text-red-600" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Coluna Direita: Calendário Interativo ou Grade de Meses */}
              <div className="flex-1 p-4 space-y-3.5">
                {/* Switcher Interno */}
                <div className="flex items-center bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setAba('calendario')}
                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      aba === 'calendario'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    De Data até Data
                  </button>
                  <button
                    type="button"
                    onClick={() => setAba('meses')}
                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      aba === 'meses'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Escolher Mês
                  </button>
                </div>

                {aba === 'meses' ? (
                  /* GRADE DE 12 MESES */
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between px-1">
                      <button
                        type="button"
                        onClick={() => setGridAno((y) => y - 1)}
                        className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="text-sm font-black text-slate-900 font-mono">
                        {gridAno}
                      </span>
                      <button
                        type="button"
                        onClick={() => setGridAno((y) => Math.min(hoje.getFullYear(), y + 1))}
                        disabled={gridAno >= hoje.getFullYear()}
                        className={`p-1.5 rounded-xl transition-colors ${
                          gridAno >= hoje.getFullYear()
                            ? 'opacity-30 cursor-not-allowed'
                            : 'hover:bg-slate-100 text-slate-600 cursor-pointer'
                        }`}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {MESES_NOMES.map((nome, idx) => {
                        const ym = `${gridAno}-${pad2(idx + 1)}`;
                        const isFuturo = ym > anoMesAtual;
                        const isAtual = ym === anoMesAtual;
                        const selecionado = periodo === 'personalizado' && mesReferencia === ym;

                        return (
                          <button
                            key={ym}
                            type="button"
                            disabled={isFuturo}
                            onClick={() => {
                              onSelectMes(ym);
                              setOpen(false);
                            }}
                            className={`relative py-3 px-2 rounded-2xl border text-center transition-all ${
                              isFuturo
                                ? 'opacity-35 border-slate-100 bg-slate-50/50 text-slate-400 cursor-not-allowed'
                                : selecionado
                                ? 'bg-slate-900 border-slate-900 text-white shadow-md cursor-pointer scale-[1.02]'
                                : 'bg-white hover:bg-slate-50 border-slate-200/80 hover:border-slate-300 text-slate-800 cursor-pointer'
                            }`}
                          >
                            <p className="text-xs font-black">{MESES_CURTOS[idx]}</p>
                            <p
                              className={`text-[10px] truncate ${
                                selecionado ? 'text-slate-300' : 'text-slate-400'
                              }`}
                            >
                              {nome}
                            </p>
                            {isAtual && (
                              <span
                                className={`absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full ${
                                  selecionado ? 'bg-emerald-400' : 'bg-emerald-500'
                                }`}
                                title="Mês atual"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  /* CALENDÁRIO INTERATIVO DE INTERVALO */
                  <div className="space-y-3">
                    {/* Mostrador Visual De -> Até */}
                    <div className="grid grid-cols-11 items-center gap-1.5 bg-slate-50 p-2 rounded-2xl border border-slate-200/70">
                      <div
                        className={`col-span-5 px-2.5 py-1.5 rounded-xl border transition-all ${
                          !selecionandoFim
                            ? 'bg-white border-slate-300 shadow-2xs'
                            : 'bg-transparent border-transparent'
                        }`}
                      >
                        <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">
                          Data Inicial
                        </p>
                        <p className="text-xs font-black font-mono text-slate-900">
                          {formatarDataBrCurta(rangeVisual.ini) || '--/--/----'}
                        </p>
                      </div>

                      <div className="col-span-1 flex justify-center text-slate-400">
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>

                      <div
                        className={`col-span-5 px-2.5 py-1.5 rounded-xl border transition-all ${
                          selecionandoFim
                            ? 'bg-white border-red-400 ring-2 ring-red-500/15 shadow-2xs'
                            : 'bg-white border-slate-200/80'
                        }`}
                      >
                        <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">
                          {selecionandoFim ? 'Clique no fim' : 'Data Final'}
                        </p>
                        <p className="text-xs font-black font-mono text-slate-900">
                          {formatarDataBrCurta(rangeVisual.fim) || '--/--/----'}
                        </p>
                      </div>
                    </div>

                    {/* Navegação do Mês no Calendário */}
                    <div className="flex items-center justify-between px-1">
                      <button
                        type="button"
                        onClick={() => mudarMesCalendario(-1)}
                        className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="text-xs font-black text-slate-900">
                        {MESES_NOMES[calMes]} {calAno}
                      </span>
                      <button
                        type="button"
                        onClick={() => mudarMesCalendario(1)}
                        className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Cabeçalho Dias da Semana */}
                    <div className="grid grid-cols-7 text-center">
                      {DIAS_SEMANA.map((d) => (
                        <span
                          key={d}
                          className="text-[10px] font-black uppercase text-slate-400 py-1"
                        >
                          {d}
                        </span>
                      ))}
                    </div>

                    {/* Grade de Dias */}
                    <div
                      className="grid grid-cols-7 gap-y-1"
                      onMouseLeave={() => setHoverDate(null)}
                    >
                      {diasCalendario.map((cell) => {
                        const isInicio = cell.iso === rangeVisual.ini;
                        const isFim = cell.iso === rangeVisual.fim;
                        const isMeio =
                          rangeVisual.ini &&
                          rangeVisual.fim &&
                          cell.iso > rangeVisual.ini &&
                          cell.iso < rangeVisual.fim;
                        const isHoje = cell.iso === hojeIso;
                        const isFuturo = cell.iso > hojeIso;

                        return (
                          <button
                            key={cell.iso}
                            type="button"
                            disabled={isFuturo}
                            onClick={() => handleDayClick(cell.iso)}
                            onMouseEnter={() => {
                              if (selecionandoFim) setHoverDate(cell.iso);
                            }}
                            className={`relative h-8 text-xs font-mono transition-all flex items-center justify-center ${
                              isFuturo
                                ? 'text-slate-300 cursor-not-allowed'
                                : isInicio && isFim
                                ? 'bg-slate-900 text-white font-black rounded-xl shadow-xs cursor-pointer z-10'
                                : isInicio
                                ? 'bg-slate-900 text-white font-black rounded-l-xl shadow-xs cursor-pointer z-10'
                                : isFim
                                ? 'bg-red-600 text-white font-black rounded-r-xl shadow-xs cursor-pointer z-10'
                                : isMeio
                                ? 'bg-red-50 text-red-900 font-bold cursor-pointer'
                                : cell.mesAtual
                                ? 'text-slate-700 hover:bg-slate-100 font-semibold rounded-xl cursor-pointer'
                                : 'text-slate-300 hover:bg-slate-50 rounded-xl cursor-pointer'
                            }`}
                          >
                            <span>{cell.dia}</span>
                            {isHoje && !isInicio && !isFim && (
                              <span className="absolute bottom-1 w-1 h-1 rounded-full bg-red-500" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Rodapé de Confirmação */}
                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-amber-500" />
                        <span>
                          {diasSelecionadosDraft}{' '}
                          {diasSelecionadosDraft === 1 ? 'dia' : 'dias'}
                        </span>
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setOpen(false)}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          disabled={!draftInicio || !draftFim}
                          onClick={() => {
                            const fimFinal = selecionandoFim ? draftInicio : draftFim;
                            const [iniOk, fimOk] =
                              draftInicio <= fimFinal
                                ? [draftInicio, fimFinal]
                                : [fimFinal, draftInicio];
                            const limitesMes = obterLimitesDoMes(iniOk.slice(0, 7));
                            if (iniOk === limitesMes.inicio && fimOk === limitesMes.fim) {
                              onSelectMes(iniOk.slice(0, 7));
                            } else {
                              onApplyRange(iniOk, fimOk);
                            }
                            setOpen(false);
                          }}
                          className="px-4 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 active:scale-[0.98] text-white text-xs font-black shadow-sm shadow-red-600/20 transition-all cursor-pointer"
                        >
                          Aplicar Período
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
