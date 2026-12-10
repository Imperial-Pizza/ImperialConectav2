'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Coffee,
  FileCheck2,
  LogIn,
  LogOut,
  Play,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import { Portal } from '@/components/ui/Portal';
import { pontoApi } from '../../apis/pontoApi';
import {
  TIPO_BATIDA_LABELS,
  formatDateBr,
  formatSecondsToHoursMinutes,
} from '../../utils/pontoFormatters';
import {
  exportarEspelhoPdf,
  exportarEspelhoPlanilha,
} from '../../utils/pontoExports';
import type {
  AjustePonto,
  BatidaPonto,
  ColaboradorPonto,
  EspelhoDiaItem,
  EspelhoMensalData,
  TipoBatida,
} from '../../types';
import { EspelhoHeaderToolbar } from './EspelhoHeaderToolbar';
import { EspelhoKpiStats } from './EspelhoKpiStats';
import { EspelhoCalendarGrid } from './EspelhoCalendarGrid';
import { EspelhoAjustesList } from './EspelhoAjustesList';

interface EspelhoMensalPanelProps {
  mode: 'self' | 'admin';
  espelho: EspelhoMensalData | null;
  loading: boolean;
  mes: string;
  onChangeMes: (mes: string) => void;
  onReload: () => Promise<void>;
  // Exclusivo para modo admin
  funcionarios?: ColaboradorPonto[];
  selectedColabId?: string;
  onSelectColab?: (id: string) => void;
}

const TIPOS_OPTIONS: {
  tipo: TipoBatida;
  icon: LucideIcon;
  defaultHora: string;
}[] = [
  { tipo: 'entrada', icon: LogIn, defaultHora: '08:00' },
  { tipo: 'saida_intervalo', icon: Coffee, defaultHora: '12:00' },
  { tipo: 'volta_intervalo', icon: Play, defaultHora: '13:00' },
  { tipo: 'saida', icon: LogOut, defaultHora: '17:00' },
];

const QUICK_REASONS = [
  'Esqueci de registrar no horário',
  'Totem da loja indisponível',
  'Batida registrada no turno errado',
  'Atividade externa / operação',
];

const JUSTIFICATIVA_TIPOS = [
  'Atestado Médico',
  'Falta Justificada',
  'Folga / Banco de Horas',
  'Declaração / Licença',
];

const JORNADA_PRESETS = [
  {
    label: 'Comercial (08h–17h)',
    entrada: '08:00',
    saida_intervalo: '12:00',
    volta_intervalo: '13:00',
    saida: '17:00',
  },
  {
    label: 'Operação Loja (15h–23h20)',
    entrada: '15:00',
    saida_intervalo: '19:00',
    volta_intervalo: '20:00',
    saida: '23:20',
  },
  {
    label: 'Turno 6h (17h–23h15)',
    entrada: '17:00',
    saida_intervalo: '20:00',
    volta_intervalo: '20:15',
    saida: '23:15',
  },
];

function getDefaultHoraForTipo(tipo: TipoBatida): string {
  return TIPOS_OPTIONS.find((o) => o.tipo === tipo)?.defaultHora ?? '08:00';
}

function getCurrentYearMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function getTodayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(d.getDate()).padStart(2, '0')}`;
}

function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return -1;
  return h * 60 + m;
}

export function EspelhoMensalPanel({
  mode,
  espelho,
  loading,
  mes,
  onChangeMes,
  onReload,
  funcionarios = [],
  selectedColabId = '',
  onSelectColab,
}: EspelhoMensalPanelProps) {
  const isCurrentMonth = mes === getCurrentYearMonth();

  // Modal de solicitação de ajuste (modo colaborador)
  const [ajusteModalOpen, setAjusteModalOpen] = useState(false);
  const [ajusteModalDate, setAjusteModalDate] = useState<string>('');
  const [ajusteAcao, setAjusteAcao] = useState<'incluir' | 'editar' | 'excluir'>(
    'incluir'
  );
  const [ajusteBatidaId, setAjusteBatidaId] = useState<number | null>(null);
  const [ajusteTipo, setAjusteTipo] = useState<TipoBatida>('entrada');
  const [ajusteHora, setAjusteHora] = useState('08:00');
  const [ajusteMotivo, setAjusteMotivo] = useState('');
  const [sendingAjuste, setSendingAjuste] = useState(false);

  // Modal de adição/edição administrativa (modo ADM)
  const [adminAddDate, setAdminAddDate] = useState<string | null>(null);
  const [editingBatida, setEditingBatida] = useState<BatidaPonto | null>(null);
  const [admLaunchMode, setAdmLaunchMode] = useState<'single' | 'justified'>(
    'single'
  );
  const [admTipo, setAdmTipo] = useState<TipoBatida>('entrada');
  const [admHora, setAdmHora] = useState('08:00');
  const [admObs, setAdmObs] = useState('');

  // Campos para Falta Justificada (4 batidas automáticas)
  const [justCategoria, setJustCategoria] =
    useState<string>('Atestado Médico');
  const [justHorarios, setJustHorarios] = useState<{
    entrada: string;
    saida_intervalo: string;
    volta_intervalo: string;
    saida: string;
  }>({
    entrada: '08:00',
    saida_intervalo: '12:00',
    volta_intervalo: '13:00',
    saida: '17:00',
  });
  const [justMotivo, setJustMotivo] = useState('');
  const [savingAdm, setSavingAdm] = useState(false);

  useEffect(() => {
    onReload().catch(() => {});
  }, [mes, selectedColabId]);

  // Mapa de ajustes indexado por YYYY-MM-DD
  const ajustesPorData = useMemo<Record<string, AjustePonto[]>>(() => {
    const map: Record<string, AjustePonto[]> = {};
    if (!espelho) return map;
    for (const aj of espelho.ajustes) {
      const key = aj.data_referencia.slice(0, 10);
      if (!map[key]) map[key] = [];
      map[key].push(aj);
    }
    return map;
  }, [espelho]);

  const ajustesDaCompetencia = useMemo(() => {
    if (!espelho) return [];
    const list = espelho.ajustes.filter((a) =>
      a.data_referencia.startsWith(mes)
    );
    return list.length > 0 ? list : espelho.ajustes;
  }, [espelho, mes]);

  const ajustesPendentesCount = useMemo(() => {
    if (!espelho) return 0;
    return espelho.ajustes.filter((a) => a.status === 'pendente').length;
  }, [espelho]);

  const diasUteisPassados = useMemo(() => {
    const dias = espelho?.dias ?? [];
    let uteisPassados = 0;
    for (const dia of dias) {
      if (!dia.is_futuro && !dia.fim_de_semana) {
        uteisPassados++;
      }
    }
    return uteisPassados;
  }, [espelho]);

  // Cálculo em tempo real das horas que serão abonadas pelas 4 batidas
  const justPreviewTotals = useMemo(() => {
    const mEnt = timeToMinutes(justHorarios.entrada);
    const mInt = timeToMinutes(justHorarios.saida_intervalo);
    const mRet = timeToMinutes(justHorarios.volta_intervalo);
    const mSai = timeToMinutes(justHorarios.saida);

    if (
      mEnt < 0 ||
      mInt < 0 ||
      mRet < 0 ||
      mSai < 0 ||
      !(mEnt < mInt && mInt < mRet && mRet < mSai)
    ) {
      return { valid: false, workedFmt: '00h 00m', breakFmt: '00h 00m' };
    }

    const workedSec = (mInt - mEnt + (mSai - mRet)) * 60;
    const breakSec = (mRet - mInt) * 60;
    return {
      valid: true,
      workedFmt: formatSecondsToHoursMinutes(workedSec),
      breakFmt: formatSecondsToHoursMinutes(breakSec),
    };
  }, [justHorarios]);

  // Batidas existentes na data selecionada dentro do modal de ajuste (modo self)
  const batidasNaDataModal = useMemo(() => {
    if (!espelho || !ajusteModalDate) return [];
    return (
      espelho.dias.find((d) => d.data === ajusteModalDate)?.resumo.batidas ?? []
    );
  }, [espelho, ajusteModalDate]);

  const openAjusteSelfModal = (
    dia?: EspelhoDiaItem,
    suggestedTipo?: TipoBatida,
    targetBatida?: BatidaPonto
  ) => {
    const defaultDate =
      dia?.data ??
      espelho?.dias.find((d) => d.is_hoje)?.data ??
      (isCurrentMonth ? getTodayIso() : `${mes}-01`);

    setAjusteModalDate(defaultDate);

    if (targetBatida) {
      setAjusteAcao('editar');
      setAjusteBatidaId(targetBatida.id);
      setAjusteTipo(targetBatida.tipo);
      setAjusteHora(targetBatida.hora.slice(0, 5));
    } else {
      const nextTipo = suggestedTipo ?? dia?.resumo.proxima_batida ?? 'entrada';
      setAjusteAcao('incluir');
      setAjusteBatidaId(null);
      setAjusteTipo(nextTipo);
      setAjusteHora(getDefaultHoraForTipo(nextTipo));
    }

    setAjusteMotivo('');
    setAjusteModalOpen(true);
  };

  const openAddAdminModal = (
    dia: EspelhoDiaItem,
    suggestedTipo?: TipoBatida,
    initialMode: 'single' | 'justified' = 'single'
  ) => {
    const tipo = suggestedTipo ?? dia.resumo.proxima_batida ?? 'entrada';
    setAdminAddDate(dia.data);
    setEditingBatida(null);
    setAdmLaunchMode(initialMode);
    setAdmTipo(tipo);
    setAdmHora(getDefaultHoraForTipo(tipo));
    setAdmObs('');
    setJustMotivo('');
  };

  const openEditAdminModal = (b: BatidaPonto) => {
    setEditingBatida(b);
    setAdminAddDate(null);
    setAdmLaunchMode('single');
    setAdmTipo(b.tipo);
    setAdmHora(b.hora.slice(0, 5));
    setAdmObs(b.observacao || '');
  };

  const handleSolicitarAjuste = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ajusteModalDate) return;
    setSendingAjuste(true);
    try {
      await pontoApi.solicitarMeuAjuste({
        acao: ajusteAcao,
        batida_id: ajusteAcao !== 'incluir' ? ajusteBatidaId : null,
        data: ajusteModalDate,
        hora: ajusteHora,
        tipo: ajusteTipo,
        motivo: ajusteMotivo,
      });
      toast.success(
        'Solicitação enviada para aprovação do Departamento Administrativo!'
      );
      setAjusteModalOpen(false);
      setAjusteMotivo('');
      await onReload();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Erro ao solicitar ajuste.'
      );
    } finally {
      setSendingAjuste(false);
    }
  };

  const handleSaveAdminBatida = async (e: React.FormEvent) => {
    e.preventDefault();

    // Fluxo de Falta Justificada (lança automaticamente as 4 batidas do dia)
    if (!editingBatida && admLaunchMode === 'justified') {
      if (!adminAddDate || !espelho?.colaborador.id) return;

      if (!justPreviewTotals.valid) {
        toast.error(
          'Os 4 horários devem estar em ordem crescente (Entrada < Intervalo < Retorno < Saída).'
        );
        return;
      }

      const diaExistente = espelho.dias.find((d) => d.data === adminAddDate);
      const batidasExistentes = diaExistente?.resumo.batidas ?? [];

      if (batidasExistentes.length > 0) {
        const confirmReplace = window.confirm(
          `O dia ${formatDateBr(adminAddDate)} já possui ${
            batidasExistentes.length
          } batida(s). Deseja substituí-las pelas 4 batidas da falta justificada?`
        );
        if (!confirmReplace) return;
      }

      const detalhe = justMotivo.trim();
      const observacaoFinal = `[Falta Justificada - ${justCategoria}]${
        detalhe ? ` ${detalhe}` : ''
      }`.slice(0, 245);

      setSavingAdm(true);
      try {
        // Remove batidas parciais anteriores caso o administrador tenha confirmado substituição
        for (const oldBatida of batidasExistentes) {
          await pontoApi.excluirBatidaAdmin(oldBatida.id);
        }

        const sequencia: { tipo: TipoBatida; hora: string }[] = [
          { tipo: 'entrada', hora: justHorarios.entrada },
          { tipo: 'saida_intervalo', hora: justHorarios.saida_intervalo },
          { tipo: 'volta_intervalo', hora: justHorarios.volta_intervalo },
          { tipo: 'saida', hora: justHorarios.saida },
        ];

        for (const item of sequencia) {
          await pontoApi.lancarBatidaAdmin({
            colaborador_id: espelho.colaborador.id,
            data: adminAddDate,
            hora: item.hora,
            tipo: item.tipo,
            observacao: observacaoFinal,
          });
        }

        toast.success(
          `Falta justificada lançada com as 4 batidas (${justPreviewTotals.workedFmt})!`
        );
        setAdminAddDate(null);
        setJustMotivo('');
        await onReload();
      } catch (err) {
        toast.error(
          err instanceof Error
            ? err.message
            : 'Erro ao lançar as 4 batidas da falta justificada.'
        );
      } finally {
        setSavingAdm(false);
      }
      return;
    }

    // Fluxo normal: Batida individual (adição ou edição)
    setSavingAdm(true);
    try {
      if (editingBatida) {
        await pontoApi.editarBatidaAdmin(editingBatida.id, {
          data: editingBatida.data_referencia,
          hora: admHora,
          tipo: admTipo,
          observacao: admObs,
        });
        toast.success('Batida atualizada!');
      } else if (adminAddDate && espelho?.colaborador.id) {
        await pontoApi.lancarBatidaAdmin({
          colaborador_id: espelho.colaborador.id,
          data: adminAddDate,
          hora: admHora,
          tipo: admTipo,
          observacao: admObs || 'Incluído no espelho pelo Administrativo',
        });
        toast.success('Batida adicionada ao espelho!');
      }
      setEditingBatida(null);
      setAdminAddDate(null);
      setAdmObs('');
      await onReload();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Erro ao salvar batida.'
      );
    } finally {
      setSavingAdm(false);
    }
  };

  const handleDeleteBatida = async (b: BatidaPonto) => {
    if (
      !window.confirm(
        `Excluir batida ${TIPO_BATIDA_LABELS[b.tipo]} (${b.hora})?`
      )
    ) {
      return;
    }
    try {
      await pontoApi.excluirBatidaAdmin(b.id);
      toast.success('Batida removida.');
      await onReload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao excluir.');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5"
    >
      {/* Cabeçalho + Seletor de Mês */}
      <EspelhoHeaderToolbar
        mode={mode}
        mes={mes}
        hasEspelho={Boolean(espelho)}
        funcionarios={funcionarios}
        selectedColabId={selectedColabId}
        onSelectColab={onSelectColab}
        onChangeMes={onChangeMes}
        onExportPdf={() => {
          if (espelho) exportarEspelhoPdf(espelho);
        }}
        onExportPlanilha={() => {
          if (espelho) exportarEspelhoPlanilha(espelho);
        }}
      />

      {/* KPIs Mensais com Ícones e Médias */}
      {espelho && (
        <EspelhoKpiStats
          espelho={espelho}
          diasUteisPassados={diasUteisPassados}
          ajustesPendentesCount={ajustesPendentesCount}
          onClickAjustes={() => {
            document
              .getElementById('espelho-ajustes-section')
              ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
        />
      )}

      {/* Área Principal: Calendário Mensal + Painel Inspetor do Dia */}
      {loading && !espelho ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 animate-pulse">
          <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-3xl p-5 h-[440px] bg-slate-100/50" />
          <div className="bg-white border border-slate-200/90 rounded-3xl p-5 h-[440px] bg-slate-100/50" />
        </div>
      ) : !espelho ? (
        <div className="bg-white border border-slate-200/90 rounded-3xl p-10 text-center text-xs font-medium text-slate-500 shadow-xs">
          Selecione um colaborador para visualizar o espelho mensal.
        </div>
      ) : (
        <>
          <EspelhoCalendarGrid
            mode={mode}
            mes={mes}
            dias={espelho.dias}
            ajustesPorData={ajustesPorData}
            onRequestAjusteSelf={openAjusteSelfModal}
            onAddBatidaAdmin={openAddAdminModal}
            onEditBatidaAdmin={openEditAdminModal}
            onDeleteBatidaAdmin={handleDeleteBatida}
          />

          {ajustesDaCompetencia.length > 0 && (
            <div id="espelho-ajustes-section">
              <EspelhoAjustesList
                mode={mode}
                ajustes={ajustesDaCompetencia}
                onOpenNewAjuste={
                  mode === 'self' ? () => openAjusteSelfModal() : undefined
                }
              />
            </div>
          )}
        </>
      )}

      {/* Modal Solicitar Ajuste (Modo Colaborador) */}
      {ajusteModalOpen && (
        <Portal>
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-5 max-h-[92vh] overflow-y-auto"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-amber-600">
                    Aprovação pelo Administrativo
                  </span>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 mt-0.5">
                    Solicitar Ajuste de Ponto
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setAjusteModalOpen(false)}
                  className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSolicitarAjuste} className="space-y-4">
                {/* Data + Horário */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                      Data de Referência
                    </label>
                    <input
                      type="date"
                      value={ajusteModalDate}
                      max={getTodayIso()}
                      onChange={(e) => {
                        setAjusteModalDate(e.target.value);
                        setAjusteAcao('incluir');
                        setAjusteBatidaId(null);
                      }}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs font-bold text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                      Horário Correto
                    </label>
                    <input
                      type="time"
                      value={ajusteHora}
                      onChange={(e) => setAjusteHora(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs font-black font-mono text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Tipo de Solicitação (exibido quando já existem batidas no dia) */}
                {batidasNaDataModal.length > 0 && (
                  <div className="space-y-2">
                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500">
                      O que você deseja ajustar neste dia?
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-2xl">
                      {(
                        [
                          { id: 'incluir', label: 'Incluir Batida' },
                          { id: 'editar', label: 'Corrigir Horário' },
                          { id: 'excluir', label: 'Remover Batida' },
                        ] as const
                      ).map((op) => {
                        const active = ajusteAcao === op.id;
                        return (
                          <button
                            key={op.id}
                            type="button"
                            onClick={() => {
                              setAjusteAcao(op.id);
                              if (op.id !== 'incluir' && !ajusteBatidaId) {
                                const first = batidasNaDataModal[0];
                                if (first) {
                                  setAjusteBatidaId(first.id);
                                  setAjusteTipo(first.tipo);
                                  setAjusteHora(first.hora.slice(0, 5));
                                }
                              }
                            }}
                            className={`py-2 px-2 rounded-xl text-[11px] font-black transition-all cursor-pointer ${
                              active
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            {op.label}
                          </button>
                        );
                      })}
                    </div>

                    {ajusteAcao !== 'incluir' && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {batidasNaDataModal.map((b) => {
                          const selected = ajusteBatidaId === b.id;
                          return (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => {
                                setAjusteBatidaId(b.id);
                                setAjusteTipo(b.tipo);
                                setAjusteHora(b.hora.slice(0, 5));
                              }}
                              className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                                selected
                                  ? 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              {TIPO_BATIDA_LABELS[b.tipo]} ({b.hora})
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Seletor Visual de Turno / Tipo da Batida */}
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                    Turno da Batida
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {TIPOS_OPTIONS.map(({ tipo, icon: Icon }) => {
                      const selected = ajusteTipo === tipo;
                      return (
                        <button
                          key={tipo}
                          type="button"
                          onClick={() => {
                            setAjusteTipo(tipo);
                            if (ajusteAcao === 'incluir') {
                              setAjusteHora(getDefaultHoraForTipo(tipo));
                            }
                          }}
                          className={`flex flex-col items-start p-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                            selected
                              ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          <Icon
                            className={`w-4 h-4 ${
                              selected ? 'text-amber-400' : 'text-slate-400'
                            }`}
                          />
                          <span className="text-[11px] font-black mt-1.5 leading-tight">
                            {TIPO_BATIDA_LABELS[tipo]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Justificativa + Chips Rápidos */}
                <div className="space-y-2">
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500">
                    Justificativa
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_REASONS.map((reason) => (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => setAjusteMotivo(reason)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200/80 text-[10px] font-bold text-slate-600 transition-colors cursor-pointer"
                      >
                        {reason}
                      </button>
                    ))}
                  </div>
                  <textarea
                    value={ajusteMotivo}
                    onChange={(e) => setAjusteMotivo(e.target.value)}
                    required
                    minLength={4}
                    placeholder="Descreva o motivo do ajuste para análise do Administrativo..."
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-slate-50/50 focus:bg-white text-xs text-slate-800 h-20 resize-none focus:border-slate-900 focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setAjusteModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={sendingAjuste}
                    className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-black shadow-md shadow-red-600/20 cursor-pointer"
                  >
                    {sendingAjuste ? 'Enviando...' : 'Enviar Solicitação'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        </Portal>
      )}

      {/* Modal Administrativo: Batida Individual OU Falta Justificada (4 Batidas) */}
      {(adminAddDate || editingBatida) && (
        <Portal>
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-5 max-h-[92vh] overflow-y-auto"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-purple-600">
                    Gestão Administrativa (ADM-01)
                  </span>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 mt-0.5">
                    {editingBatida
                      ? 'Editar Batida Registrada'
                      : admLaunchMode === 'justified'
                      ? 'Lançar Falta Justificada (4 Batidas)'
                      : 'Incluir Batida Manual no Espelho'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {espelho?.colaborador.nome} •{' '}
                    <strong>
                      {formatDateBr(
                        editingBatida?.data_referencia ?? adminAddDate ?? ''
                      )}
                    </strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAdminAddDate(null);
                    setEditingBatida(null);
                  }}
                  className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Alternador de Modo (apenas na criação, não na edição individual) */}
              {!editingBatida && (
                <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-2xl">
                  <button
                    type="button"
                    onClick={() => setAdmLaunchMode('single')}
                    className={`py-2 px-3 rounded-xl text-xs font-black transition-all cursor-pointer ${
                      admLaunchMode === 'single'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Batida Individual
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdmLaunchMode('justified')}
                    className={`py-2 px-3 rounded-xl text-xs font-black transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      admLaunchMode === 'justified'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    <span>Falta Justificada (4 Batidas)</span>
                  </button>
                </div>
              )}

              <form onSubmit={handleSaveAdminBatida} className="space-y-4">
                {!editingBatida && admLaunchMode === 'justified' ? (
                  <>
                    {/* Categoria da Falta Justificada */}
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500">
                        Motivo do Abono
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {JUSTIFICATIVA_TIPOS.map((cat) => {
                          const selected = justCategoria === cat;
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setJustCategoria(cat)}
                              className={`px-3 py-2 rounded-xl border text-xs font-black text-left transition-all cursor-pointer ${
                                selected
                                  ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              {cat}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Presets + 4 Horários da Jornada */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <label className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                          4 Batidas Automáticas do Dia
                        </label>
                        {justPreviewTotals.valid ? (
                          <span className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-[10px] font-black text-indigo-700 font-mono">
                            Crédito: {justPreviewTotals.workedFmt} (+
                            {justPreviewTotals.breakFmt} int.)
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-red-600">
                            Horários fora de ordem
                          </span>
                        )}
                      </div>

                      {/* Atalhos de Turno */}
                      <div className="flex flex-wrap gap-1.5">
                        {JORNADA_PRESETS.map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() =>
                              setJustHorarios({
                                entrada: preset.entrada,
                                saida_intervalo: preset.saida_intervalo,
                                volta_intervalo: preset.volta_intervalo,
                                saida: preset.saida,
                              })
                            }
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200/80 text-[10px] font-bold text-slate-700 transition-colors cursor-pointer"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {(
                          [
                            { key: 'entrada', label: '1. Entrada' },
                            { key: 'saida_intervalo', label: '2. Saída Int.' },
                            { key: 'volta_intervalo', label: '3. Volta Int.' },
                            { key: 'saida', label: '4. Saída Final' },
                          ] as const
                        ).map(({ key, label }) => (
                          <div
                            key={key}
                            className="rounded-2xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-1"
                          >
                            <span className="block text-[10px] font-black text-slate-500 truncate">
                              {label}
                            </span>
                            <input
                              type="time"
                              value={justHorarios[key]}
                              onChange={(e) =>
                                setJustHorarios((prev) => ({
                                  ...prev,
                                  [key]: e.target.value,
                                }))
                              }
                              required
                              className="w-full bg-white px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-black font-mono text-slate-900 focus:border-indigo-600 focus:outline-none"
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Justificativa / Detalhamento */}
                    <div>
                      <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                        Justificativa da Falta (Salva nas 4 Batidas)
                      </label>
                      <textarea
                        value={justMotivo}
                        onChange={(e) => setJustMotivo(e.target.value)}
                        required
                        placeholder="Ex: Apresentou atestado médico de 1 dia assinado pelo Dr. Carlos..."
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs text-slate-800 h-20 resize-none focus:border-indigo-600 focus:outline-none"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    {/* Seletor Visual do Turno Individual */}
                    <div>
                      <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                        Turno da Batida
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {TIPOS_OPTIONS.map(({ tipo, icon: Icon }) => {
                          const selected = admTipo === tipo;
                          return (
                            <button
                              key={tipo}
                              type="button"
                              onClick={() => {
                                setAdmTipo(tipo);
                                if (!editingBatida) {
                                  setAdmHora(getDefaultHoraForTipo(tipo));
                                }
                              }}
                              className={`flex flex-col items-start p-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                                selected
                                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              <Icon
                                className={`w-4 h-4 ${
                                  selected
                                    ? 'text-emerald-400'
                                    : 'text-slate-400'
                                }`}
                              />
                              <span className="text-[11px] font-black mt-1.5 leading-tight">
                                {TIPO_BATIDA_LABELS[tipo]}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                          Horário
                        </label>
                        <input
                          type="time"
                          value={admHora}
                          onChange={(e) => setAdmHora(e.target.value)}
                          required
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs font-black font-mono text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                          Observação / Auditoria
                        </label>
                        <input
                          type="text"
                          value={admObs}
                          onChange={(e) => setAdmObs(e.target.value)}
                          placeholder="Ex: Lançamento autorizado pela gerência..."
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs text-slate-800 focus:border-slate-900 focus:outline-none"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAdminAddDate(null);
                      setEditingBatida(null);
                    }}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={
                      savingAdm ||
                      (!editingBatida &&
                        admLaunchMode === 'justified' &&
                        !justPreviewTotals.valid)
                    }
                    className={`px-5 py-2.5 rounded-xl disabled:opacity-60 text-white text-xs font-black shadow-md cursor-pointer ${
                      !editingBatida && admLaunchMode === 'justified'
                        ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/20'
                        : 'bg-slate-900 hover:bg-slate-800'
                    }`}
                  >
                    {savingAdm
                      ? 'Salvando...'
                      : !editingBatida && admLaunchMode === 'justified'
                      ? 'Lançar 4 Batidas Abonadas'
                      : 'Salvar no Espelho'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        </Portal>
      )}
    </motion.div>
  );
}
