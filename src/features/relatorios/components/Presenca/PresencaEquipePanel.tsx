'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Coffee,
  Download,
  FileSpreadsheet,
  FileText,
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
import type {
  BatidaPonto,
  EquipeMembroDia,
  PainelEquipeData,
  StatusDiaPonto,
} from '@/features/ponto/types';
import type { CmvPeriodoTipo } from '@/features/estoque/types';
import { CmvDateRangePicker } from '../Cmv/CmvDateRangePicker';
import { obterLimitesDoMes } from '../../hooks/useCmv';
import {
  exportarPresencaPagamentosCsv,
  exportarPresencaPagamentosPdf,
  exportarPresencaPagamentosXlsx,
} from '../../utils/presencaPagamentosExport';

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

function calcularIntervaloPreset(tipo: CmvPeriodoTipo): {
  inicio: string;
  fim: string;
} {
  const hoje = getTodayIso();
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

export function PresencaEquipePanel() {
  const [periodo, setPeriodo] = useState<CmvPeriodoTipo>('diario');
  const [dataInicio, setDataInicio] = useState<string>(getTodayIso);
  const [dataFim, setDataFim] = useState<string>(getTodayIso);
  const [mesReferencia, setMesReferencia] = useState<string>('');

  const [painel, setPainel] = useState<PainelEquipeData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [depFilter, setDepFilter] = useState('TODOS');
  const [viewMode, setViewMode] = useState<PresencaViewMode>('cards');
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!exportMenuOpen) return;
    const onOutside = (e: MouseEvent | TouchEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target as Node)
      ) {
        setExportMenuOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExportMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('touchstart', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('touchstart', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [exportMenuOpen]);

  const carregarPresenca = useCallback(
    async (ini: string, fim: string, silent = false) => {
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await pontoApi.obterPainelEquipe({
          data: ini,
          data_inicio: ini,
          data_fim: fim,
        });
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

  const hojeIso = getTodayIso();
  const isToday = dataInicio === hojeIso && dataFim === hojeIso;
  const isMultiDay = dataInicio !== dataFim;

  useAutoRefresh(
    () => carregarPresenca(dataInicio, dataFim, true),
    {
      intervalMs: 5_000,
      enabled: dataFim === hojeIso,
      immediate: false,
    }
  );

  useEffect(() => {
    void carregarPresenca(dataInicio, dataFim, false);
  }, [dataInicio, dataFim, carregarPresenca]);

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
    [mesReferencia, dataFim, handleSelectMes]
  );

  const handleApplyRange = useCallback((inicio: string, fim: string) => {
    setPeriodo('personalizado');
    setMesReferencia('');
    setDataInicio(inicio);
    setDataFim(fim);
  }, []);

  const equipeCompleta = useMemo<EquipeMembroDia[]>(
    () => painel?.equipe ?? [],
    [painel?.equipe]
  );

  // Exibe apenas colaboradores que registraram pelo menos uma batida no período
  const equipeComBatida = useMemo<EquipeMembroDia[]>(
    () => equipeCompleta.filter((item) => item.resumo_dia.batidas.length > 0),
    [equipeCompleta]
  );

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
  }, [equipeComBatida, depFilter, search]);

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
                  {isToday
                    ? 'Ao vivo · Hoje'
                    : isMultiDay
                    ? `${formatDateBr(dataInicio)} – ${formatDateBr(dataFim)}`
                    : formatDateBr(dataInicio)}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Visão consolidada de comparecimento, batidas registradas e carga horária do período
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
              apenasHoje
            />

            <div
              ref={exportMenuRef}
              className="relative inline-block shrink-0 text-left"
            >
              <button
                type="button"
                disabled={loading || filteredList.length === 0}
                onClick={() => setExportMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={exportMenuOpen}
                title="Exportar planilha (.xlsx / .csv) ou PDF de pagamentos"
                className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold shadow-xs transition-all cursor-pointer shrink-0"
              >
                <Download
                  className={`w-3.5 h-3.5 shrink-0 ${
                    loading || filteredList.length === 0
                      ? 'text-slate-400'
                      : 'text-emerald-400'
                  }`}
                />
                <span>Exportar</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                    exportMenuOpen ? 'rotate-180 text-white' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {exportMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.14, ease: 'easeOut' }}
                    role="menu"
                    className="absolute right-0 mt-2 w-64 bg-white border border-slate-200/90 rounded-2xl p-1.5 shadow-xl shadow-slate-900/10 z-50 space-y-1"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setExportMenuOpen(false);
                        exportarPresencaPagamentosXlsx({
                          dataInicio,
                          dataFim,
                          dataPagamentoIso: hojeIso,
                          membros: filteredList,
                        });
                      }}
                      className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors text-left cursor-pointer group"
                    >
                      <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <FileSpreadsheet className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="block text-xs font-black text-slate-900">
                          Planilha Excel (.xlsx)
                        </span>
                        <span className="block text-[10px] font-medium text-slate-500 truncate">
                          Excel e Google Planilhas
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setExportMenuOpen(false);
                        exportarPresencaPagamentosCsv({
                          dataInicio,
                          dataFim,
                          dataPagamentoIso: hojeIso,
                          membros: filteredList,
                        });
                      }}
                      className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors text-left cursor-pointer group"
                    >
                      <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200/80 text-blue-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <FileSpreadsheet className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="block text-xs font-black text-slate-900">
                          Arquivo CSV (.csv)
                        </span>
                        <span className="block text-[10px] font-medium text-slate-500 truncate">
                          Importação em lote / bancos
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setExportMenuOpen(false);
                        exportarPresencaPagamentosPdf({
                          dataInicio,
                          dataFim,
                          dataPagamentoIso: hojeIso,
                          membros: filteredList,
                        });
                      }}
                      className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors text-left cursor-pointer group"
                    >
                      <div className="w-9 h-9 rounded-xl bg-red-50 border border-red-200/80 text-red-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="block text-xs font-black text-slate-900">
                          Exportar em PDF
                        </span>
                        <span className="block text-[10px] font-medium text-slate-500 truncate">
                          Tabela limpa p/ impressão
                        </span>
                      </div>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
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
            onClick={() => carregarPresenca(dataInicio, dataFim)}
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

                  {/* Setor + Vínculo/Valor + Justificada */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] font-bold text-slate-700">
                      <Building2 className="w-3 h-3 text-slate-400" />
                      {colaborador.departamento_nome || 'Sem setor'}
                    </span>
                    {(() => {
                      const isColabDiarista =
                        colaborador.modalidade_remuneracao === 'diarista' ||
                        colaborador.tipo_contratacao?.toLowerCase() ===
                          'diarista' ||
                        colaborador.tipo_remuneracao === 'diaria' ||
                        colaborador.tipo_remuneracao === 'horista';
                      const diasTrab =
                        item.dias_trabalhados_periodo ??
                        (resumo_dia.batidas.length > 0 ? 1 : 0);
                      const valBase = Math.max(
                        0,
                        Number(colaborador.valor_remuneracao ?? 0)
                      );
                      const valTotal = isColabDiarista
                        ? diasTrab * valBase
                        : valBase;

                      return (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-bold border ${
                            isColabDiarista
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-blue-50 text-blue-700 border-blue-200'
                          }`}
                        >
                          <span>{isColabDiarista ? 'Diarista' : 'Fixo'}</span>
                          {valBase > 0 && (
                            <span className="font-mono font-black">
                              •{' '}
                              {valTotal.toLocaleString('pt-BR', {
                                style: 'currency',
                                currency: 'BRL',
                              })}
                            </span>
                          )}
                        </span>
                      );
                    })()}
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

                {/* Rodapé: Horas Trabalhadas, Intervalo e Dias no Mês */}
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100">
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

                  <div className="rounded-xl bg-slate-50/70 px-3 py-2">
                    <span className="text-[10px] font-bold text-slate-400 block">
                      {isMultiDay ? 'Dias (Período)' : 'Dias (Mês)'}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-black text-slate-800 mt-0.5">
                      <Calendar className="w-3 h-3 text-red-500" />
                      {(isMultiDay
                        ? item.dias_trabalhados_periodo ?? item.dias_trabalhados_mes
                        : item.dias_trabalhados_mes) ?? 0}
                      d
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2.5">
          {/* Linhas em Cards Horizontais Executivos */}
          {filteredList.map((item) => {
            const { colaborador, resumo_dia } = item;
            const meta = STATUS_DIA_META[resumo_dia.status_dia];
            const justificada = hasJustificativa(resumo_dia.batidas);
            const initials = getInitials(colaborador.nome);

            const isColabDiarista =
              colaborador.modalidade_remuneracao === 'diarista' ||
              colaborador.tipo_contratacao?.toLowerCase() === 'diarista' ||
              colaborador.tipo_remuneracao === 'diaria' ||
              colaborador.tipo_remuneracao === 'horista';

            const diasExibidos =
              (isMultiDay
                ? item.dias_trabalhados_periodo ?? item.dias_trabalhados_mes
                : item.dias_trabalhados_mes) ?? 0;

            const diasCalculoDiaria =
              item.dias_trabalhados_periodo ??
              (resumo_dia.batidas.length > 0 ? 1 : 0);

            const valBase = Math.max(
              0,
              Number(colaborador.valor_remuneracao ?? 0)
            );
            const valTotal = isColabDiarista
              ? diasCalculoDiaria * valBase
              : valBase;

            const accentBarClass =
              resumo_dia.status_dia === 'trabalhando'
                ? 'bg-emerald-500'
                : resumo_dia.status_dia === 'em_intervalo'
                ? 'bg-amber-400'
                : resumo_dia.status_dia === 'encerrado'
                ? 'bg-slate-400'
                : 'bg-slate-200';

            const cardBorderTint =
              resumo_dia.status_dia === 'trabalhando'
                ? 'border-emerald-200/80 hover:border-emerald-300'
                : resumo_dia.status_dia === 'em_intervalo'
                ? 'border-amber-200/80 hover:border-amber-300'
                : 'border-slate-200/90 hover:border-slate-300';

            return (
              <div
                key={colaborador.id}
                className={`group relative overflow-hidden bg-white border ${cardBorderTint} rounded-2xl sm:rounded-3xl px-4 sm:px-6 py-4 shadow-xs hover:shadow-md transition-all`}
              >
                {/* Barra lateral de status */}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 top-3 bottom-3 w-1 rounded-r-full ${accentBarClass}`}
                />

                <div className="flex flex-col lg:grid lg:grid-cols-12 lg:items-center gap-4">
                  {/* Coluna 1: Identidade, Vínculo e Setor */}
                  <div className="lg:col-span-3 flex items-center gap-3.5 min-w-0">
                    <div className="relative shrink-0">
                      {colaborador.foto_url ? (
                        <img
                          src={colaborador.foto_url}
                          alt={colaborador.nome}
                          className="w-11 h-11 rounded-2xl object-cover border border-slate-200 shadow-2xs"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white font-black text-xs flex items-center justify-center shadow-xs">
                          {initials}
                        </div>
                      )}
                      <span
                        title={meta.label}
                        className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full ring-2 ring-white ${meta.dotClass}`}
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-sm font-black text-slate-900 truncate">
                          {colaborador.nome}
                        </h3>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border ${
                            isColabDiarista
                              ? 'bg-amber-50 text-amber-800 border-amber-200/90'
                              : 'bg-blue-50 text-blue-700 border-blue-200/90'
                          }`}
                        >
                          {isColabDiarista ? 'Diarista' : 'Fixo'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium mt-0.5 truncate">
                        <span className="truncate">
                          {colaborador.cargo || 'Colaborador'}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="inline-flex items-center gap-1 font-bold text-slate-700 shrink-0">
                          <Building2 className="w-3 h-3 text-slate-400" />
                          {colaborador.departamento_nome || 'Geral'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Coluna 2: Status + Chips da Linha do Tempo de Batidas */}
                  <div className="lg:col-span-4 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-black border shrink-0 ${meta.badgeClass}`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`}
                      />
                      {meta.label}
                    </span>

                    {justificada && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                        <CheckCircle2 className="w-3 h-3" />
                        Justificada
                      </span>
                    )}

                    {resumo_dia.batidas.length === 0 ? (
                      <span className="text-[11px] font-medium text-slate-400 italic">
                        Sem batidas
                      </span>
                    ) : (
                      <div className="inline-flex flex-wrap items-center gap-1.5 bg-slate-50/90 border border-slate-200/70 rounded-xl px-2 py-1">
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

                  {/* Coluna 3: Blocos de Métricas Estruturadas */}
                  <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                    {/* Trabalhado */}
                    <div className="rounded-xl bg-emerald-50/45 border border-emerald-200/60 px-3 py-1.5">
                      <span className="text-[9px] font-black uppercase tracking-wider text-emerald-700/80 block">
                        Trabalhado
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-black text-emerald-800 tabular-nums mt-0.5">
                        <Clock className="w-3 h-3 text-emerald-600 shrink-0" />
                        {resumo_dia.horas_trabalhadas_fmt || '00:00'}
                      </span>
                    </div>

                    {/* Intervalo */}
                    <div className="rounded-xl bg-amber-50/40 border border-amber-200/60 px-3 py-1.5">
                      <span className="text-[9px] font-black uppercase tracking-wider text-amber-700/80 block">
                        Intervalo
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-amber-800 tabular-nums mt-0.5">
                        <Coffee className="w-3 h-3 text-amber-500 shrink-0" />
                        {resumo_dia.intervalo_fmt || '00:00'}
                      </span>
                    </div>

                    {/* Dias */}
                    <div className="rounded-xl bg-slate-50/90 border border-slate-200/80 px-3 py-1.5">
                      <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block">
                        {isMultiDay ? 'Período' : 'No Mês'}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-black text-slate-800 tabular-nums mt-0.5">
                        <Calendar className="w-3 h-3 text-red-500 shrink-0" />
                        {diasExibidos}d
                      </span>
                    </div>

                    {/* Valor Calculado */}
                    <div className="rounded-xl bg-slate-900 text-white px-3 py-1.5 shadow-2xs">
                      <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block">
                        {isColabDiarista ? 'Diárias' : 'Salário'}
                      </span>
                      <span className="inline-flex items-center gap-0.5 font-mono text-xs font-black text-emerald-400 tabular-nums mt-0.5">
                        {valBase > 0 ? (
                          valTotal.toLocaleString('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          })
                        ) : (
                          <span className="text-slate-400 font-semibold">
                            —
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
