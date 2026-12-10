'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  FileCheck2,
  Fingerprint,
  Search,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { CustomSelect } from '@/components/ui/CustomSelect';
import {
  STATUS_DIA_META,
  TIPO_BATIDA_BADGE,
  TIPO_BATIDA_SHORT,
  formatDateBr,
} from '../../utils/pontoFormatters';
import {
  exportarEquipePdf,
  exportarEquipePlanilha,
} from '../../utils/pontoExports';
import { PontoExportMenu } from '../shared/PontoExportMenu';
import type {
  BatidaPonto,
  EquipeMembroDia,
  PainelEquipeData,
  StatusDiaPonto,
} from '../../types';

interface EquipeOnlinePanelProps {
  data: string;
  painel: PainelEquipeData | null;
  loading: boolean;
  onChangeData: (novaData: string) => void;
  onReload: () => Promise<void>;
  onOpenEspelhoColaborador: (colaboradorId: string, mesAno: string) => void;
}

type StatusFilter = 'todos' | 'trabalhando' | 'em_intervalo' | 'encerrado';

const STATUS_PRIORITY: Record<StatusDiaPonto, number> = {
  trabalhando: 0,
  em_intervalo: 1,
  encerrado: 2,
  sem_registro: 3,
};

function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dt = new Date(y, m - 1, d + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(dt.getDate()).padStart(2, '0')}`;
}

function getTodayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(d.getDate()).padStart(2, '0')}`;
}

function hasJustificativaBatidas(batidas: BatidaPonto[]): boolean {
  return batidas.some(
    (b) =>
      b.observacao &&
      b.observacao.toLowerCase().includes('falta justificada')
  );
}

export function EquipeOnlinePanel({
  data,
  painel,
  loading,
  onChangeData,
  onReload,
  onOpenEspelhoColaborador,
}: EquipeOnlinePanelProps) {
  const dateInputRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState('');
  const [depFilter, setDepFilter] = useState('TODOS');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');

  useEffect(() => {
    onReload().catch(() => {});
  }, [data]);

  const isToday = data === getTodayIso();

  // Base apenas com colaboradores que possuem batidas registradas na data
  const equipeComBatida = useMemo<EquipeMembroDia[]>(() => {
    const lista = painel?.equipe ?? [];
    return lista.filter((item) => item.resumo_dia.batidas.length > 0);
  }, [painel?.equipe]);

  const counts = useMemo(() => {
    let trabalhando = 0;
    let intervalo = 0;
    let encerrado = 0;

    for (const item of equipeComBatida) {
      if (item.resumo_dia.status_dia === 'trabalhando') trabalhando++;
      else if (item.resumo_dia.status_dia === 'em_intervalo') intervalo++;
      else if (item.resumo_dia.status_dia === 'encerrado') encerrado++;
    }

    return {
      totalComPonto: equipeComBatida.length,
      trabalhando,
      intervalo,
      encerrado,
    };
  }, [equipeComBatida]);

  const depOptions = useMemo(() => {
    const base = [
      { value: 'TODOS', label: 'Todos os Departamentos', icon: Building2 },
    ];
    if (!painel?.departamentos) return base;
    for (const dep of painel.departamentos) {
      base.push({
        value: dep.codigo || dep.nome,
        label: dep.nome,
        icon: Building2,
      });
    }
    return base;
  }, [painel?.departamentos]);

  const filteredEquipe = useMemo<EquipeMembroDia[]>(() => {
    const q = search.trim().toLowerCase();

    return equipeComBatida
      .filter((item) => {
        if (
          statusFilter !== 'todos' &&
          item.resumo_dia.status_dia !== statusFilter
        ) {
          return false;
        }

        if (depFilter !== 'TODOS') {
          const matchCode =
            (item.colaborador.departamento_codigo || '').toUpperCase() ===
            depFilter.toUpperCase();
          const matchName =
            (item.colaborador.departamento_nome || '').toLowerCase() ===
            depFilter.toLowerCase();
          if (!matchCode && !matchName) return false;
        }

        if (q) {
          const hay =
            `${item.colaborador.nome} ${item.colaborador.cargo} ${item.colaborador.departamento_nome}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const pa = STATUS_PRIORITY[a.resumo_dia.status_dia] ?? 9;
        const pb = STATUS_PRIORITY[b.resumo_dia.status_dia] ?? 9;
        if (pa !== pb) return pa - pb;
        return a.colaborador.nome.localeCompare(b.colaborador.nome, 'pt-BR');
      });
  }, [equipeComBatida, search, depFilter, statusFilter]);

  const handleOpenDatePicker = () => {
    const el = dateInputRef.current;
    if (!el) return;
    if ('showPicker' in el && typeof el.showPicker === 'function') {
      try {
        el.showPicker();
        return;
      } catch {
        // Fallback
      }
    }
    el.focus();
    el.click();
  };

  const toggleStatusCard = (target: StatusFilter) => {
    setStatusFilter((prev) => (prev === target ? 'todos' : target));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5"
    >
      {/* Cabeçalho Alinhado ao Design System */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl px-4 py-4 sm:px-6 sm:py-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-sm shrink-0">
              <Users className="w-5 h-5 text-emerald-400" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Gestão Administrativa • Tempo Real
                </span>
                {isToday && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[9px] font-black uppercase tracking-wider text-emerald-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Ao Vivo
                  </span>
                )}
              </div>
              <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight truncate">
                Equipe Online & Presença
              </h1>
            </div>
          </div>

          {/* Navegador de Data + Menu Exportar (PDF / Planilha) */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="inline-flex items-center h-10 bg-slate-50 border border-slate-200/90 rounded-xl p-1 flex-1 sm:flex-initial justify-between">
              <button
                type="button"
                onClick={() => onChangeData(shiftIsoDate(data, -1))}
                title="Dia anterior"
                className="w-8 h-full rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-white hover:shadow-2xs transition-all cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="relative h-full">
                <button
                  type="button"
                  onClick={handleOpenDatePicker}
                  title="Escolher data"
                  className="h-full inline-flex items-center justify-center gap-2 px-3 rounded-lg hover:bg-white hover:shadow-2xs text-xs font-black text-slate-800 transition-all cursor-pointer min-w-[146px]"
                >
                  <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>
                    {isToday
                      ? `Hoje, ${formatDateBr(data).slice(0, 5)}`
                      : formatDateBr(data)}
                  </span>
                </button>
                <input
                  ref={dateInputRef}
                  type="date"
                  value={data}
                  max={getTodayIso()}
                  onChange={(e) => {
                    if (e.target.value) onChangeData(e.target.value);
                  }}
                  aria-label="Selecionar data de presença"
                  className="sr-only"
                />
              </div>

              <button
                type="button"
                disabled={isToday}
                onClick={() => onChangeData(shiftIsoDate(data, 1))}
                title="Próximo dia"
                className="w-8 h-full rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 disabled:opacity-30 disabled:pointer-events-none hover:bg-white hover:shadow-2xs transition-all cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <PontoExportMenu
              disabled={filteredEquipe.length === 0}
              onExportPdf={() => exportarEquipePdf(data, filteredEquipe, painel)}
              onExportPlanilha={() =>
                exportarEquipePlanilha(data, filteredEquipe)
              }
            />
          </div>
        </div>
      </div>

      {/* 4 Cards Interativos de KPIs (apenas colaboradores que bateram ponto) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 items-stretch">
        {/* Card 1: Total com Ponto Registrado */}
        <button
          type="button"
          onClick={() => setStatusFilter('todos')}
          className={`bg-white border rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-xs flex flex-col justify-between space-y-2 text-left transition-all cursor-pointer min-h-[112px] sm:min-h-[126px] ${
            statusFilter === 'todos'
              ? 'ring-2 ring-slate-900 border-slate-900 shadow-md'
              : 'border-slate-200/90 hover:shadow-md'
          }`}
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 truncate">
              Bateram Ponto
            </span>
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl border flex items-center justify-center bg-slate-100 text-slate-700 border-slate-200 shrink-0">
              <Fingerprint className="w-4 h-4" />
            </div>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-black text-slate-900 font-mono tabular-nums">
                {counts.totalComPonto}
              </span>
              <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase">
                presentes
              </span>
            </div>
            <p className="text-[10px] sm:text-[11px] font-medium text-slate-500 mt-0.5 truncate">
              Com batida registrada na data
            </p>
          </div>
        </button>

        {/* Card 2: Online Agora */}
        <button
          type="button"
          onClick={() => toggleStatusCard('trabalhando')}
          className={`bg-white border rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-xs flex flex-col justify-between space-y-2 text-left transition-all cursor-pointer min-h-[112px] sm:min-h-[126px] ${
            statusFilter === 'trabalhando'
              ? 'ring-2 ring-emerald-600 border-emerald-600 shadow-md'
              : 'border-slate-200/90 hover:shadow-md'
          }`}
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-600 truncate">
              {isToday ? 'Online Agora' : 'Em Turno'}
            </span>
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl border flex items-center justify-center bg-emerald-50 text-emerald-600 border-emerald-200 shrink-0 relative">
              <UserCheck className="w-4 h-4" />
              {counts.trabalhando > 0 && isToday && (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white animate-pulse" />
              )}
            </div>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-black text-emerald-700 font-mono tabular-nums">
                {counts.trabalhando}
              </span>
              <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase">
                trabalhando
              </span>
            </div>
            <p className="text-[10px] sm:text-[11px] font-medium text-slate-500 mt-0.5 truncate">
              Expediente ativo neste momento
            </p>
          </div>
        </button>

        {/* Card 3: Em Intervalo */}
        <button
          type="button"
          onClick={() => toggleStatusCard('em_intervalo')}
          className={`bg-white border rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-xs flex flex-col justify-between space-y-2 text-left transition-all cursor-pointer min-h-[112px] sm:min-h-[126px] ${
            statusFilter === 'em_intervalo'
              ? 'ring-2 ring-amber-500 border-amber-500 shadow-md'
              : 'border-slate-200/90 hover:shadow-md'
          }`}
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-amber-600 truncate">
              Em Intervalo
            </span>
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl border flex items-center justify-center bg-amber-50 text-amber-600 border-amber-200 shrink-0">
              <Coffee className="w-4 h-4" />
            </div>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-black text-amber-700 font-mono tabular-nums">
                {counts.intervalo}
              </span>
              <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase">
                em pausa
              </span>
            </div>
            <p className="text-[10px] sm:text-[11px] font-medium text-slate-500 mt-0.5 truncate">
              Horário de refeição ou descanso
            </p>
          </div>
        </button>

        {/* Card 4: Turno Encerrado */}
        <button
          type="button"
          onClick={() => toggleStatusCard('encerrado')}
          className={`bg-white border rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-xs flex flex-col justify-between space-y-2 text-left transition-all cursor-pointer min-h-[112px] sm:min-h-[126px] ${
            statusFilter === 'encerrado'
              ? 'ring-2 ring-blue-600 border-blue-600 shadow-md'
              : 'border-slate-200/90 hover:shadow-md'
          }`}
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-blue-600 truncate">
              Encerrados
            </span>
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl border flex items-center justify-center bg-blue-50 text-blue-600 border-blue-200 shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-black text-slate-900 font-mono tabular-nums">
                {counts.encerrado}
              </span>
              <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase">
                concluídos
              </span>
            </div>
            <p className="text-[10px] sm:text-[11px] font-medium text-slate-500 mt-0.5 truncate">
              Saída final já registrada
            </p>
          </div>
        </button>
      </div>

      {/* Barra de Busca e Filtros */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar entre quem bateu ponto..."
              className="w-full pl-10 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-900 focus:outline-none transition-all"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <CustomSelect
            value={depFilter}
            onChange={setDepFilter}
            options={depOptions}
            ariaLabel="Filtrar por departamento"
            activeColorClass="bg-slate-900 border-slate-900 text-white"
          />
        </div>

        {/* Pílulas Rápidas de Status (somente quem tem batida) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {(
            [
              { id: 'todos', label: 'Todos', count: counts.totalComPonto },
              {
                id: 'trabalhando',
                label: 'Online',
                count: counts.trabalhando,
              },
              {
                id: 'em_intervalo',
                label: 'Intervalo',
                count: counts.intervalo,
              },
              {
                id: 'encerrado',
                label: 'Encerrados',
                count: counts.encerrado,
              },
            ] as const
          ).map((pill) => {
            const active = statusFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStatusFilter(pill.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200/80'
                }`}
              >
                <span>{pill.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-black font-mono leading-none ${
                    active
                      ? 'bg-white/15 text-white'
                      : 'bg-slate-200/70 text-slate-600'
                  }`}
                >
                  {pill.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Lista de Colaboradores que Bateram o Ponto */}
      {loading && !painel ? (
        <div className="space-y-3 animate-pulse">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white border border-slate-200/80 rounded-3xl p-5 h-22"
            />
          ))}
        </div>
      ) : equipeComBatida.length === 0 ? (
        <div className="bg-white border border-slate-200/90 rounded-3xl p-12 text-center space-y-2.5 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 text-slate-400 flex items-center justify-center mx-auto">
            <Fingerprint className="w-6 h-6" />
          </div>
          <p className="text-sm font-black text-slate-800">
            Nenhum colaborador bateu o ponto {isToday ? 'hoje ainda' : 'nesta data'}
          </p>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Assim que alguém registrar entrada pelo sistema web ou pelo Totem da loja, aparecerá aqui automaticamente em tempo real.
          </p>
        </div>
      ) : filteredEquipe.length === 0 ? (
        <div className="bg-white border border-slate-200/90 rounded-3xl p-10 text-center space-y-2 shadow-xs">
          <Users className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-black text-slate-800">
            Nenhum colaborador presente corresponde ao filtro selecionado
          </p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('todos');
              setDepFilter('TODOS');
              setSearch('');
            }}
            className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
          >
            Limpar Filtros
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredEquipe.map(({ colaborador, resumo_dia }) => {
            const meta =
              STATUS_DIA_META[resumo_dia.status_dia] ??
              STATUS_DIA_META.trabalhando;
            const isOnline = resumo_dia.status_dia === 'trabalhando';
            const isBreak = resumo_dia.status_dia === 'em_intervalo';
            const isJustified = hasJustificativaBatidas(resumo_dia.batidas);

            const statusDotClass = isOnline
              ? 'bg-emerald-500 animate-pulse'
              : isBreak
              ? 'bg-amber-500 animate-pulse'
              : isJustified
              ? 'bg-indigo-500'
              : 'bg-slate-400';

            return (
              <div
                key={colaborador.id}
                className={`bg-white border rounded-3xl p-4 sm:px-5 sm:py-4 shadow-xs hover:shadow-md transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                  isOnline
                    ? 'border-emerald-200/90'
                    : isBreak
                    ? 'border-amber-200/90'
                    : 'border-slate-200/90'
                }`}
              >
                {/* Esquerda: Avatar com Indicador Online + Nome e Setor */}
                <div className="flex items-center gap-3.5 min-w-0 lg:w-72 shrink-0">
                  <div className="relative shrink-0">
                    <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white font-black text-xs flex items-center justify-center shadow-2xs">
                      {colaborador.avatar}
                    </div>
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full ring-2 ring-white ${statusDotClass}`}
                    />
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-slate-900 truncate">
                      {colaborador.nome}
                    </h3>
                    <p className="text-xs font-medium text-slate-500 truncate">
                      {colaborador.cargo} •{' '}
                      <strong className="text-slate-700">
                        {colaborador.departamento_nome}
                      </strong>
                    </p>
                  </div>
                </div>

                {/* Centro: Status Atual + Chips das Batidas do Dia */}
                <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center gap-2.5">
                  {isJustified ? (
                    <span className="self-start sm:self-center inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black border bg-indigo-50 text-indigo-700 border-indigo-200 shrink-0">
                      <FileCheck2 className="w-3 h-3" />
                      <span>Falta Justificada</span>
                    </span>
                  ) : (
                    <span
                      className={`self-start sm:self-center inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black border shrink-0 ${meta.badgeClass}`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`}
                      />
                      <span>{meta.label}</span>
                    </span>
                  )}

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {resumo_dia.batidas.map((b) => (
                      <span
                        key={b.id}
                        className={`px-2 py-0.5 rounded-lg border text-[11px] font-black font-mono tabular-nums ${
                          TIPO_BATIDA_BADGE[b.tipo]
                        }`}
                      >
                        {TIPO_BATIDA_SHORT[b.tipo]} {b.hora}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Direita: Horas Trabalhadas + Atalho para o Espelho */}
                <div className="flex items-center justify-between lg:justify-end gap-3 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100 shrink-0">
                  <div className="text-left lg:text-right">
                    <span className="block text-[9px] font-black uppercase tracking-wider text-slate-400">
                      Trabalhado
                    </span>
                    <span
                      className={`text-xs sm:text-sm font-black font-mono tabular-nums flex items-center gap-1 ${
                        isOnline ? 'text-emerald-700' : 'text-slate-900'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5 opacity-70" />
                      {resumo_dia.horas_trabalhadas_fmt}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onOpenEspelhoColaborador(colaborador.id, data.slice(0, 7))
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-900 hover:text-white hover:border-slate-900 text-xs font-bold text-slate-700 transition-all cursor-pointer"
                  >
                    <CalendarClock className="w-3.5 h-3.5" />
                    <span>Ver Espelho</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
