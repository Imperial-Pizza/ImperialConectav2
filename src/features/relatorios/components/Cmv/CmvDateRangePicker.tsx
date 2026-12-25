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
} from 'lucide-react';
import { obterLimitesDoMes } from '../../hooks/useCmv';
import type { CmvPeriodoTipo } from '@/features/estoque/types';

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

const MESES_CURTOS_MIN = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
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
  if (!/^\d{4}-\d{2}$/.test(anoMes)) return 'Mensal';
  const [ano, mes] = anoMes.split('-').map(Number);
  return `${MESES_CURTOS[mes - 1]} ${ano}`;
}

export function formatarDataLegivel(isoDate?: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const mesLabel = MESES_CURTOS_MIN[(m || 1) - 1] ?? '';
  return `${pad2(d)} ${mesLabel} ${y}`;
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
  apenasHoje?: boolean;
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
  apenasHoje = false,
}: CmvDateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [aba, setAba] = useState<'calendario' | 'meses'>('calendario');
  const containerRef = useRef<HTMLDivElement>(null);

  const hoje = useMemo(() => new Date(), []);
  const hojeIso = useMemo(() => toIsoDate(hoje), [hoje]);
  const anoMesAtual = `${hoje.getFullYear()}-${pad2(hoje.getMonth() + 1)}`;

  const [draftInicio, setDraftInicio] = useState<string>(dataInicio);
  const [draftFim, setDraftFim] = useState<string>(dataFim);
  const [selecionandoFim, setSelecionandoFim] = useState<boolean>(false);
  const [hoverDate, setHoverDate] = useState<string | null>(null);

  const [calAno, setCalAno] = useState<number>(() => {
    const [y] = (dataFim || hojeIso).split('-').map(Number);
    return y || hoje.getFullYear();
  });
  const [calMes, setCalMes] = useState<number>(() => {
    const [, m] = (dataFim || hojeIso).split('-').map(Number);
    return (m || hoje.getMonth() + 1) - 1;
  });
  const [gridAno, setGridAno] = useState<number>(() => hoje.getFullYear());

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

  const diasCalendario = useMemo(() => {
    const primeiroDiaSemana = new Date(calAno, calMes, 1).getDay();
    const totalDiasMes = new Date(calAno, calMes + 1, 0).getDate();
    const totalDiasMesAnterior = new Date(calAno, calMes, 0).getDate();

    const celulas: { iso: string; dia: number; mesAtual: boolean }[] = [];

    for (let i = primeiroDiaSemana - 1; i >= 0; i--) {
      const d = totalDiasMesAnterior - i;
      const dt = new Date(calAno, calMes - 1, d);
      celulas.push({ iso: toIsoDate(dt), dia: d, mesAtual: false });
    }

    for (let d = 1; d <= totalDiasMes; d++) {
      const dt = new Date(calAno, calMes, d);
      celulas.push({ iso: toIsoDate(dt), dia: d, mesAtual: true });
    }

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

  const podeAvancarMes = !mesReferencia || mesReferencia < anoMesAtual;

  return (
    <div
      ref={containerRef}
      className="relative z-30 w-full lg:w-auto flex items-center gap-2 flex-wrap sm:flex-nowrap"
    >
      {/* 1. Seletor de agrupamento/navegação mensal (altura uniforme 36px no desktop, >=40px no mobile) */}
      <div
        role="group"
        aria-label="Agrupar por mês de referência"
        className={`inline-flex items-center h-10 md:h-9 rounded-lg border px-0.5 transition-colors shadow-[0_1px_2px_rgba(16,24,40,0.04)] ${
          isMesSelecionadoAtivo
            ? 'bg-orange-50/70 border-orange-300 text-slate-900'
            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
        }`}
      >
        <button
          type="button"
          onClick={() => onNavegarMes(-1)}
          aria-label="Mês anterior"
          title="Ver mês anterior"
          className="h-8 md:h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100/80 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          aria-label="Selecionar mês de referência"
          aria-expanded={open && aba === 'meses'}
          onClick={() => (open && aba === 'meses' ? setOpen(false) : abrirPopover('meses'))}
          className="h-8 md:h-7 px-2 text-[13px] font-medium flex items-center gap-1.5 cursor-pointer rounded-md text-slate-700 hover:text-slate-900 hover:bg-slate-100/60 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
          title="Agrupar ou selecionar um mês específico"
        >
          <span className="text-slate-400 font-normal hidden sm:inline">Agrupar:</span>
          <span className={isMesSelecionadoAtivo ? 'text-orange-700 font-semibold' : 'text-slate-700'}>
            {isMesSelecionadoAtivo ? formatarMesCurtoLabel(mesReferencia) : 'Mensal'}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
              open && aba === 'meses' ? 'rotate-180' : ''
            }`}
          />
        </button>

        <button
          type="button"
          onClick={() => podeAvancarMes && onNavegarMes(1)}
          disabled={!podeAvancarMes}
          aria-label="Próximo mês"
          title="Próximo mês"
          className={`h-8 md:h-7 w-7 inline-flex items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 ${
            !podeAvancarMes
              ? 'opacity-30 cursor-not-allowed text-slate-400'
              : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/80 cursor-pointer'
          }`}
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 2. Seletor de Intervalo de Datas */}
      <button
        type="button"
        aria-label="Selecionar intervalo de datas"
        aria-expanded={open && aba === 'calendario'}
        onClick={() => (open && aba === 'calendario' ? setOpen(false) : abrirPopover('calendario'))}
        className={`inline-flex items-center justify-between sm:justify-start flex-1 sm:flex-none h-10 md:h-9 gap-2 px-3 rounded-lg border text-[13px] font-medium transition-colors cursor-pointer shadow-[0_1px_2px_rgba(16,24,40,0.04)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 ${
          isCustomRangeAtivo
            ? 'bg-orange-50/70 border-orange-300 text-slate-900'
            : 'bg-white hover:bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-700'
        }`}
        title="Escolher intervalo personalizado de datas"
      >
        <span className="inline-flex items-center gap-2">
          <CalendarIcon
            className={`w-4 h-4 shrink-0 ${
              isCustomRangeAtivo ? 'text-orange-600' : 'text-slate-400'
            }`}
          />
          <span className="tabular-nums whitespace-nowrap">
            {dataExibidaIni && dataExibidaFim
              ? `${formatarDataLegivel(dataExibidaIni)} – ${formatarDataLegivel(dataExibidaFim)}`
              : 'Selecionar período'}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform shrink-0 ${
            open && aba === 'calendario' ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Popover de Calendário e Meses */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.99 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            role="dialog"
            aria-label="Seleção de período do CMV"
            className="absolute left-0 top-full mt-2 w-full sm:w-[520px] max-w-[calc(100vw-2rem)] bg-white border border-slate-200 rounded-xl shadow-xl shadow-slate-900/10 z-50 overflow-hidden"
          >
            <div className="flex flex-col sm:flex-row">
              {/* Atalhos laterais */}
              <div className="sm:w-44 bg-slate-50/80 border-b sm:border-b-0 sm:border-r border-slate-200/80 p-3 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <p className="px-2 py-1 text-[11px] font-medium text-slate-400">
                    Meses recentes
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-1 gap-1">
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
                          className={`w-full px-2.5 py-1.5 rounded-lg text-left text-[13px] transition-colors cursor-pointer flex items-center justify-between gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 ${
                            ativo
                              ? 'bg-orange-50 text-orange-700 font-semibold border border-orange-200/80'
                              : 'text-slate-600 hover:bg-white hover:text-slate-900 font-medium'
                          }`}
                        >
                          <span className="truncate">{m.label}</span>
                          <span
                            className={`text-[11px] tabular-nums ${
                              ativo ? 'text-orange-600' : 'text-slate-400'
                            }`}
                          >
                            {m.sub}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2.5 border-t border-slate-200/70 space-y-1">
                  <p className="px-2 py-0.5 text-[11px] font-medium text-slate-400">
                    Atalhos rápidos
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-1 gap-0.5">
                    {(
                      apenasHoje
                        ? ([{ tipo: 'diario', label: 'Hoje' }] as const)
                        : ([
                            { tipo: 'diario', label: 'Hoje' },
                            { tipo: 'semanal', label: 'Últimos 7 dias' },
                            { tipo: 'quinzenal', label: 'Últimos 15 dias' },
                            { tipo: 'mensal', label: 'Últimos 30 dias' },
                            { tipo: 'trimestral', label: 'Trimestre' },
                            { tipo: 'anual', label: 'Últimos 12 meses' },
                          ] as const)
                    ).map((j) => (
                      <button
                        key={j.tipo}
                        type="button"
                        onClick={() => {
                          onSelectPreset(j.tipo);
                          setOpen(false);
                        }}
                        className={`w-full px-2.5 py-1.5 rounded-lg text-left text-[13px] transition-colors cursor-pointer flex items-center justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 ${
                          periodo === j.tipo
                            ? 'bg-orange-50 text-orange-700 font-semibold'
                            : 'text-slate-600 hover:bg-white hover:text-slate-900 font-medium'
                        }`}
                      >
                        <span className="truncate">{j.label}</span>
                        {periodo === j.tipo && <Check className="w-3.5 h-3.5 text-orange-600 shrink-0" />}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Área principal */}
              <div className="flex-1 p-4 space-y-3.5">
                <div className="flex items-center bg-slate-100 p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setAba('calendario')}
                    className={`flex-1 py-1.5 px-3 rounded-md text-xs font-medium transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 ${
                      aba === 'calendario'
                        ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(16,24,40,0.06)]'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Intervalo de datas
                  </button>
                  <button
                    type="button"
                    onClick={() => setAba('meses')}
                    className={`flex-1 py-1.5 px-3 rounded-md text-xs font-medium transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 ${
                      aba === 'meses'
                        ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(16,24,40,0.06)]'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Escolher mês
                  </button>
                </div>

                {aba === 'meses' ? (
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between px-1">
                      <button
                        type="button"
                        aria-label="Ano anterior"
                        onClick={() => setGridAno((y) => y - 1)}
                        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="text-sm font-semibold text-slate-900 tabular-nums">
                        {gridAno}
                      </span>
                      <button
                        type="button"
                        aria-label="Próximo ano"
                        onClick={() => setGridAno((y) => Math.min(hoje.getFullYear(), y + 1))}
                        disabled={gridAno >= hoje.getFullYear()}
                        className={`p-1.5 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 ${
                          gridAno >= hoje.getFullYear()
                            ? 'opacity-30 cursor-not-allowed text-slate-400'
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
                            className={`relative py-2.5 px-2 rounded-lg border text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 ${
                              isFuturo
                                ? 'opacity-35 border-slate-100 bg-slate-50/50 text-slate-400 cursor-not-allowed'
                                : selecionado
                                ? 'bg-orange-500 border-orange-500 text-white shadow-xs cursor-pointer'
                                : 'bg-white hover:bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-800 cursor-pointer'
                            }`}
                          >
                            <p className="text-xs font-semibold">{MESES_CURTOS[idx]}</p>
                            <p
                              className={`text-[11px] truncate ${
                                selecionado ? 'text-orange-100' : 'text-slate-400'
                              }`}
                            >
                              {nome}
                            </p>
                            {isAtual && (
                              <span
                                className={`absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full ${
                                  selecionado ? 'bg-white' : 'bg-emerald-500'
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
                  <div className="space-y-3">
                    <div className="grid grid-cols-11 items-center gap-1.5 bg-slate-50 p-2 rounded-lg border border-slate-200/80">
                      <div
                        className={`col-span-5 px-2.5 py-1.5 rounded-md border transition-all ${
                          !selecionandoFim
                            ? 'bg-white border-slate-300 shadow-2xs'
                            : 'bg-transparent border-transparent'
                        }`}
                      >
                        <p className="text-[10px] font-medium text-slate-400">Início</p>
                        <p className="text-xs font-semibold tabular-nums text-slate-900">
                          {formatarDataLegivel(rangeVisual.ini) || '-- --- ----'}
                        </p>
                      </div>

                      <div className="col-span-1 flex justify-center text-slate-400">
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>

                      <div
                        className={`col-span-5 px-2.5 py-1.5 rounded-md border transition-all ${
                          selecionandoFim
                            ? 'bg-white border-orange-400 ring-2 ring-orange-500/15 shadow-2xs'
                            : 'bg-white border-slate-200/80'
                        }`}
                      >
                        <p className="text-[10px] font-medium text-slate-400">
                          {selecionandoFim ? 'Selecione o fim' : 'Fim'}
                        </p>
                        <p className="text-xs font-semibold tabular-nums text-slate-900">
                          {formatarDataLegivel(rangeVisual.fim) || '-- --- ----'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between px-1">
                      <button
                        type="button"
                        aria-label="Mês anterior no calendário"
                        onClick={() => mudarMesCalendario(-1)}
                        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="text-[13px] font-semibold text-slate-900">
                        {MESES_NOMES[calMes]} {calAno}
                      </span>
                      <button
                        type="button"
                        aria-label="Próximo mês no calendário"
                        onClick={() => mudarMesCalendario(1)}
                        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-7 text-center">
                      {DIAS_SEMANA.map((d) => (
                        <span key={d} className="text-[11px] font-medium text-slate-400 py-1">
                          {d}
                        </span>
                      ))}
                    </div>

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
                            className={`relative h-8 text-xs tabular-nums transition-colors flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 ${
                              isFuturo
                                ? 'text-slate-300 cursor-not-allowed'
                                : isInicio && isFim
                                ? 'bg-orange-500 text-white font-semibold rounded-lg shadow-2xs cursor-pointer z-10'
                                : isInicio
                                ? 'bg-orange-500 text-white font-semibold rounded-l-lg shadow-2xs cursor-pointer z-10'
                                : isFim
                                ? 'bg-orange-500 text-white font-semibold rounded-r-lg shadow-2xs cursor-pointer z-10'
                                : isMeio
                                ? 'bg-orange-50 text-orange-900 font-medium cursor-pointer'
                                : cell.mesAtual
                                ? 'text-slate-700 hover:bg-slate-100 font-medium rounded-lg cursor-pointer'
                                : 'text-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer'
                            }`}
                          >
                            <span>{cell.dia}</span>
                            {isHoje && !isInicio && !isFim && (
                              <span className="absolute bottom-1 w-1 h-1 rounded-full bg-orange-500" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-500 tabular-nums">
                        {diasSelecionadosDraft}{' '}
                        {diasSelecionadosDraft === 1 ? 'dia selecionado' : 'dias selecionados'}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setOpen(false)}
                          className="h-8 px-3 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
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
                          className="h-8 px-3.5 rounded-lg bg-orange-500 hover:bg-orange-600 active:bg-orange-700 disabled:opacity-50 text-white text-xs font-medium shadow-[0_1px_2px_rgba(16,24,40,0.05)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
                        >
                          Aplicar período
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
