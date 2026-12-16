'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  LayoutGrid,
  List,
  Loader2,
  Search,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { CustomSelect } from '@/components/ui/CustomSelect';
import { useAutoRefresh } from '@/lib/hooks/useAutoRefresh';
import { pontoApi } from '@/features/ponto/apis/pontoApi';
import {
  STATUS_DIA_META,
  TIPO_BATIDA_BADGE,
  TIPO_BATIDA_SHORT,
  formatDateBr,
} from '@/features/ponto/utils/pontoFormatters';
import {
  exportarEquipePdf,
  exportarEquipePlanilha,
} from '@/features/ponto/utils/pontoExports';
import { PontoExportMenu } from '@/features/ponto/components/shared/PontoExportMenu';
import type {
  BatidaPonto,
  EquipeMembroDia,
  PainelEquipeData,
  StatusDiaPonto,
} from '@/features/ponto/types';

type PresencaFilter =
  | 'todos'
  | 'trabalhando'
  | 'em_intervalo'
  | 'encerrado';

type PresencaViewMode = 'cards' | 'list';

const STATUS_PRIORITY: Record<StatusDiaPonto, number> = {
  trabalhando: 0,
  em_intervalo: 1,
  encerrado: 2,
  sem_registro: 3,
};

function getTodayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(d.getDate()).padStart(2, '0')}`;
}

function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dt = new Date(y, m - 1, d + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(dt.getDate()).padStart(2, '0')}`;
}

function hasJustificativa(batidas: BatidaPonto[]): boolean {
  return batidas.some(
    (b) =>
      b.observacao && b.observacao.toLowerCase().includes('falta justificada')
  );
}

function getInitials(nome: string): string {
  const parts = nome.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function PresencaEquipePanel() {
  const dateInputRef = useRef<HTMLInputElement>(null);
  const [data, setData] = useState<string>(getTodayIso);
  const [painel, setPainel] = useState<PainelEquipeData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [depFilter, setDepFilter] = useState('TODOS');
  const [statusFilter, setStatusFilter] = useState<PresencaFilter>('todos');
  const [viewMode, setViewMode] = useState<PresencaViewMode>('cards');

  const carregarPresenca = useCallback(
    async (targetDate: string, silent = false) => {
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await pontoApi.obterPainelEquipe({ data: targetDate });
        setPainel(res);
        setError(null);
      } catch (err) {
        if (!silent) {
          const msg =
            err instanceof Error
              ? err.message
              : 'Não foi possível carregar as presenças da equipe.';
          setError(msg);
          toast.error(msg);
        } else {
          throw err;
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    []
  );

  const isToday = data === getTodayIso();

  useAutoRefresh(
    () => carregarPresenca(data, true),
    {
      intervalMs: 5_000,
      enabled: isToday,
      immediate: false,
    }
  );

  useEffect(() => {
    void carregarPresenca(data, false);
  }, [data, carregarPresenca]);

  const equipeCompleta = useMemo<EquipeMembroDia[]>(
    () => painel?.equipe ?? [],
    [painel?.equipe]
  );

  // Exibe apenas colaboradores que registraram pelo menos uma batida na data
  const equipeComBatida = useMemo<EquipeMembroDia[]>(
    () => equipeCompleta.filter((item) => item.resumo_dia.batidas.length > 0),
    [equipeCompleta]
  );

  const counts = useMemo(() => {
    let trabalhando = 0;
    let intervalo = 0;
    let encerrado = 0;

    for (const item of equipeComBatida) {
      const st = item.resumo_dia.status_dia;
      if (st === 'trabalhando') trabalhando++;
      else if (st === 'em_intervalo') intervalo++;
      else if (st === 'encerrado') encerrado++;
    }

    const totalEquipe = equipeCompleta.length;
    const presentes = equipeComBatida.length;
    const taxaPresenca =
      totalEquipe > 0 ? Math.round((presentes / totalEquipe) * 100) : 0;

    return {
      totalEquipe,
      presentes,
      trabalhando,
      intervalo,
      encerrado,
      taxaPresenca,
    };
  }, [equipeCompleta.length, equipeComBatida]);

  const depOptions = useMemo(() => {
    const deps = painel?.departamentos ?? [];
    return [
      { value: 'TODOS', label: 'Todos os setores' },
      ...deps.map((d) => ({ value: d.id, label: d.nome })),
    ];
  }, [painel?.departamentos]);

  const filteredList = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('pt-BR');

    return equipeComBatida
      .filter((item) => {
        if (
          depFilter !== 'TODOS' &&
          item.colaborador.departamento_id !== depFilter
        ) {
          return false;
        }
        const st = item.resumo_dia.status_dia;
        if (statusFilter !== 'todos' && st !== statusFilter) {
          return false;
        }
        if (!q) return true;

        return [
          item.colaborador.nome,
          item.colaborador.cargo,
          item.colaborador.departamento_nome,
        ]
          .join(' ')
          .toLocaleLowerCase('pt-BR')
          .includes(q);
      })
      .sort(
        (a, b) =>
          STATUS_PRIORITY[a.resumo_dia.status_dia] -
            STATUS_PRIORITY[b.resumo_dia.status_dia] ||
          a.colaborador.nome.localeCompare(b.colaborador.nome, 'pt-BR')
      );
  }, [equipeComBatida, depFilter, statusFilter, search]);

  const statusTabs: { id: PresencaFilter; label: string; count: number }[] = [
    { id: 'todos', label: 'Todos', count: counts.presentes },
    { id: 'trabalhando', label: 'Trabalhando', count: counts.trabalhando },
    { id: 'em_intervalo', label: 'Em intervalo', count: counts.intervalo },
    { id: 'encerrado', label: 'Encerrado', count: counts.encerrado },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Cabeçalho Principal */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white flex items-center justify-center shrink-0 shadow-sm">
              <UserCheck className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight leading-tight">
                  Presença Diária da Equipe
                </h1>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                    isToday
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isToday ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                    }`}
                  />
                  {isToday ? 'Ao vivo · Hoje' : formatDateBr(data)}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Visão consolidada de comparecimento, batidas registradas e carga horária do dia
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center bg-slate-50 border border-slate-200/90 rounded-2xl p-1 shadow-2xs">
              <button
                type="button"
                onClick={() => setData((prev) => shiftIsoDate(prev, -1))}
                title="Dia anterior"
                aria-label="Dia anterior"
                className="p-2 rounded-xl text-slate-600 hover:bg-white hover:text-slate-900 hover:shadow-2xs transition-all cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => dateInputRef.current?.showPicker?.()}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-bold text-slate-800 hover:text-slate-950 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 text-red-600" />
                <span className="tabular-nums">{formatDateBr(data)}</span>
              </button>
              <input
                ref={dateInputRef}
                type="date"
                value={data}
                onChange={(e) => {
                  if (e.target.value) setData(e.target.value);
                }}
                aria-label="Selecionar data"
                className="sr-only"
              />

              <button
                type="button"
                onClick={() => setData((prev) => shiftIsoDate(prev, 1))}
                title="Próximo dia"
                aria-label="Próximo dia"
                className="p-2 rounded-xl text-slate-600 hover:bg-white hover:text-slate-900 hover:shadow-2xs transition-all cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {!isToday && (
              <button
                type="button"
                onClick={() => setData(getTodayIso())}
                className="px-3.5 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200/80 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
              >
                Hoje
              </button>
            )}

            <PontoExportMenu
              disabled={loading || filteredList.length === 0}
              onExportPlanilha={() => exportarEquipePlanilha(data, filteredList)}
              onExportPdf={() => exportarEquipePdf(data, filteredList)}
            />
          </div>
        </div>

        <div className="border-t border-slate-100" />

        {/* Barra de Busca + Setor + Alternador Lista/Cards */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="relative flex-1 min-w-0">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar colaborador por nome, cargo ou setor..."
              aria-label="Buscar colaborador"
              className="w-full pl-10 pr-9 py-2.5 bg-slate-50/90 hover:bg-slate-100/60 focus:bg-white border border-slate-200/90 rounded-2xl text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/10 transition-all shadow-2xs"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                title="Limpar busca"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="w-full md:w-64">
            <CustomSelect
              value={depFilter}
              onChange={setDepFilter}
              options={depOptions}
              placeholder="Todos os setores"
            />
          </div>

          {/* Toggle Cards / Lista */}
          <div
            role="group"
            aria-label="Modo de visualização"
            className="inline-flex items-center self-start md:self-auto bg-slate-100/90 border border-slate-200/80 rounded-2xl p-1 gap-1 shrink-0"
          >
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              aria-pressed={viewMode === 'cards'}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Cards</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Lista</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPIs do Dia */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-emerald-50/80 via-white to-white border border-emerald-200/80 rounded-3xl p-5 shadow-xs flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-800">
              Presentes no Dia
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <p className="text-2xl font-black text-emerald-700 tabular-nums">
                {counts.presentes}
              </p>
              <span className="text-xs font-black text-emerald-700 tabular-nums">
                {counts.taxaPresenca}%
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-emerald-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${counts.taxaPresenca}%` }}
              />
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-3xl p-5 shadow-xs flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">
              Trabalhando Agora
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="text-2xl font-black text-slate-900 tabular-nums">
              {counts.trabalhando}
            </p>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
              Em atividade no momento
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-3xl p-5 shadow-xs flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">
              Em Intervalo
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Coffee className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="text-2xl font-black text-slate-900 tabular-nums">
              {counts.intervalo}
            </p>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
              Pausa de refeição / descanso
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-3xl p-5 shadow-xs flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">
              Jornada Encerrada
            </span>
            <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="text-2xl font-black text-slate-900 tabular-nums">
              {counts.encerrado}
            </p>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
              Turno finalizado no dia
            </p>
          </div>
        </div>
      </div>

      {/* Filtros de Status + Contador */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {statusTabs.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer border ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200/90 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-black tabular-nums ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <span className="text-[11px] font-semibold text-slate-500 shrink-0">
          Exibindo <strong className="text-slate-800">{filteredList.length}</strong> de{' '}
          <strong className="text-slate-800">{counts.presentes}</strong> presentes
        </span>
      </div>

      {/* Conteúdo: Cards ou Lista */}
      {loading ? (
        <div className="flex min-h-[260px] items-center justify-center rounded-3xl border border-slate-200/80 bg-white">
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-red-600" />
            <span className="text-xs font-semibold text-slate-500">
              Carregando presenças do dia...
            </span>
          </div>
        </div>
      ) : error ? (
        <div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-center space-y-3">
          <p className="text-sm font-bold text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => carregarPresenca(data)}
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all cursor-pointer"
          >
            Tentar novamente
          </button>
        </div>
      ) : filteredList.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-12 text-center space-y-2">
          <Users className="mx-auto h-8 w-8 text-slate-300" />
          <p className="text-sm font-bold text-slate-700">
            Nenhuma presença registrada
          </p>
          <p className="text-xs text-slate-500">
            {equipeComBatida.length === 0
              ? 'Nenhum colaborador registrou batida de ponto nesta data.'
              : 'Ajuste os filtros de status, setor ou pesquisa para visualizar os registros.'}
          </p>
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredList.map((item) => {
            const { colaborador, resumo_dia } = item;
            const meta = STATUS_DIA_META[resumo_dia.status_dia];
            const justificada = hasJustificativa(resumo_dia.batidas);
            const initials = getInitials(colaborador.nome);

            return (
              <article
                key={colaborador.id}
                className="bg-white border border-slate-200/90 rounded-3xl p-5 shadow-xs hover:border-slate-300 hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  {/* Topo: Avatar + Nome + Status */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {colaborador.foto_url ? (
                        <img
                          src={colaborador.foto_url}
                          alt={colaborador.nome}
                          className="w-11 h-11 rounded-2xl object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-xs">
                          {initials}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="font-black text-slate-900 text-sm leading-snug truncate">
                          {colaborador.nome}
                        </h3>
                        <p className="text-[11px] font-medium text-slate-500 truncate">
                          {colaborador.cargo || 'Colaborador'}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-black border shrink-0 ${meta.badgeClass}`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`}
                      />
                      {meta.label}
                    </span>
                  </div>

                  {/* Setor + Justificada */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] font-bold text-slate-700">
                      <Building2 className="w-3 h-3 text-slate-400" />
                      {colaborador.departamento_nome || 'Sem setor'}
                    </span>
                    {justificada && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                        <CheckCircle2 className="w-3 h-3" />
                        Justificada
                      </span>
                    )}
                  </div>

                  {/* Batidas do dia */}
                  <div className="bg-slate-50/80 border border-slate-100 rounded-2xl p-3 space-y-1.5">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                      Batidas registradas
                    </span>
                    {resumo_dia.batidas.length === 0 ? (
                      <span className="text-[11px] font-medium text-slate-400 block">
                        Nenhuma marcação neste dia
                      </span>
                    ) : (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {resumo_dia.batidas.map((b) => (
                          <span
                            key={b.id}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                              TIPO_BATIDA_BADGE[b.tipo]
                            }`}
                          >
                            <span>{TIPO_BATIDA_SHORT[b.tipo]}</span>
                            <span className="font-mono">
                              {b.data_hora.slice(11, 16)}
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Rodapé: Horas Trabalhadas e Intervalo */}
                <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100">
                  <div className="rounded-xl bg-slate-50/70 px-3 py-2">
                    <span className="text-[10px] font-bold text-slate-400 block">
                      Trabalhado
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-black text-slate-800 mt-0.5">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {resumo_dia.horas_trabalhadas_fmt || '00:00'}
                    </span>
                  </div>

                  <div className="rounded-xl bg-slate-50/70 px-3 py-2">
                    <span className="text-[10px] font-bold text-slate-400 block">
                      Intervalo
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-slate-600 mt-0.5">
                      <Coffee className="w-3 h-3 text-slate-400" />
                      {resumo_dia.intervalo_fmt || '00:00'}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-200/90 rounded-3xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-[10px] font-black uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-5">Colaborador</th>
                  <th className="py-3.5 px-4">Setor</th>
                  <th className="py-3.5 px-4">Status do Dia</th>
                  <th className="py-3.5 px-4">Batidas</th>
                  <th className="py-3.5 px-4 text-right">Trabalhado</th>
                  <th className="py-3.5 px-5 text-right">Intervalo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredList.map((item) => {
                  const { colaborador, resumo_dia } = item;
                  const meta = STATUS_DIA_META[resumo_dia.status_dia];
                  const justificada = hasJustificativa(resumo_dia.batidas);
                  const initials = getInitials(colaborador.nome);

                  return (
                    <tr
                      key={colaborador.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          {colaborador.foto_url ? (
                            <img
                              src={colaborador.foto_url}
                              alt={colaborador.nome}
                              className="w-9 h-9 rounded-xl object-cover border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white font-black text-[11px] flex items-center justify-center shrink-0">
                              {initials}
                            </div>
                          )}
                          <div>
                            <div className="font-bold text-slate-900">
                              {colaborador.nome}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {colaborador.cargo || 'Colaborador'}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-700 font-semibold text-[11px]">
                          <Building2 className="w-3 h-3 text-slate-400" />
                          {colaborador.departamento_nome || '—'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-black border ${meta.badgeClass}`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`}
                            />
                            {meta.label}
                          </span>
                          {justificada && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              <CheckCircle2 className="w-3 h-3" />
                              Justificada
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {resumo_dia.batidas.length === 0 ? (
                          <span className="text-slate-400 text-[11px]">
                            Sem marcações
                          </span>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {resumo_dia.batidas.map((b) => (
                              <span
                                key={b.id}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                                  TIPO_BATIDA_BADGE[b.tipo]
                                }`}
                              >
                                <span>{TIPO_BATIDA_SHORT[b.tipo]}</span>
                                <span className="font-mono">
                                  {b.data_hora.slice(11, 16)}
                                </span>
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-800 tabular-nums">
                        {resumo_dia.horas_trabalhadas_fmt || '00:00'}
                      </td>

                      <td className="py-3.5 px-5 text-right font-mono text-slate-600 tabular-nums">
                        {resumo_dia.intervalo_fmt || '00:00'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </motion.div>
  );
}
