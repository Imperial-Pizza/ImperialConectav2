'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  Coffee,
  Edit3,
  FileCheck2,
  FileClock,
  FilePlus2,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  ORIGEM_BATIDA_LABELS,
  STATUS_DIA_META,
  TIPO_BATIDA_BADGE,
  TIPO_BATIDA_LABELS,
  TIPO_BATIDA_SHORT,
  formatDateBr,
} from '../../utils/pontoFormatters';
import type {
  AjustePonto,
  BatidaPonto,
  EspelhoDiaItem,
  TipoBatida,
} from '../../types';

interface EspelhoCalendarGridProps {
  mode: 'self' | 'admin';
  mes: string;
  dias: EspelhoDiaItem[];
  ajustesPorData: Record<string, AjustePonto[]>;
  onRequestAjusteSelf: (
    dia: EspelhoDiaItem,
    suggestedTipo?: TipoBatida,
    targetBatida?: BatidaPonto
  ) => void;
  onAddBatidaAdmin: (
    dia: EspelhoDiaItem,
    suggestedTipo?: TipoBatida,
    initialMode?: 'single' | 'justified'
  ) => void;
  onEditBatidaAdmin: (batida: BatidaPonto) => void;
  onDeleteBatidaAdmin: (batida: BatidaPonto) => void;
}

const WEEKDAYS_HEADER = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function extractJustificativaDia(batidas: BatidaPonto[]): string | null {
  for (const b of batidas) {
    if (
      b.observacao &&
      b.observacao.toLowerCase().includes('falta justificada')
    ) {
      return b.observacao;
    }
  }
  return null;
}

export function EspelhoCalendarGrid({
  mode,
  mes,
  dias,
  ajustesPorData,
  onRequestAjusteSelf,
  onAddBatidaAdmin,
  onEditBatidaAdmin,
  onDeleteBatidaAdmin,
}: EspelhoCalendarGridProps) {
  const defaultSelectedDate = useMemo(() => {
    const hoje = dias.find((d) => d.is_hoje);
    if (hoje) return hoje.data;
    const lastWorked = [...dias]
      .reverse()
      .find((d) => d.resumo.batidas.length > 0);
    if (lastWorked) return lastWorked.data;
    return dias[0]?.data ?? '';
  }, [dias]);

  const [selectedDate, setSelectedDate] = useState<string>(defaultSelectedDate);

  useEffect(() => {
    if (!dias.some((d) => d.data === selectedDate)) {
      setSelectedDate(defaultSelectedDate);
    }
  }, [dias, selectedDate, defaultSelectedDate]);

  const firstDayOffset = useMemo(() => {
    const [yStr, mStr] = mes.split('-');
    const y = Number(yStr);
    const m = Number(mStr);
    if (Number.isNaN(y) || Number.isNaN(m)) return 0;
    return new Date(y, m - 1, 1).getDay();
  }, [mes]);

  const selectedDia = useMemo(
    () => dias.find((d) => d.data === selectedDate) ?? dias[0] ?? null,
    [dias, selectedDate]
  );

  const selectedAjustes = selectedDia
    ? ajustesPorData[selectedDia.data] ?? []
    : [];

  const selectedJustificativa = selectedDia
    ? extractJustificativaDia(selectedDia.resumo.batidas)
    : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
      {/* Grade Mensal 7 Colunas */}
      <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-3xl p-4 sm:p-5 shadow-xs space-y-3">
        {/* Cabeçalho Dias da Semana */}
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {WEEKDAYS_HEADER.map((wd, idx) => (
            <div
              key={wd}
              className={`py-1.5 text-[10px] font-black uppercase tracking-wider ${
                idx === 0 || idx === 6 ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              {wd}
            </div>
          ))}
        </div>

        {/* Células do Mês */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {Array.from({ length: firstDayOffset }).map((_, idx) => (
            <div
              key={`empty-${idx}`}
              className="min-h-[68px] sm:min-h-[86px] rounded-2xl bg-slate-50/40 border border-transparent"
            />
          ))}

          {dias.map((dia) => {
            const isSelected = selectedDia?.data === dia.data;
            const batidas = dia.resumo.batidas;
            const hasBatidas = batidas.length > 0;
            const isJustified = Boolean(extractJustificativaDia(batidas));
            const ajustesDia = ajustesPorData[dia.data] ?? [];
            const hasPendingAjuste = ajustesDia.some(
              (a) => a.status === 'pendente'
            );
            const isIncomplete =
              hasBatidas &&
              !dia.is_hoje &&
              dia.resumo.status_dia !== 'encerrado';
            const isMissingWeekday =
              !hasBatidas &&
              !dia.fim_de_semana &&
              !dia.is_futuro &&
              !dia.is_hoje;

            const diaNum = dia.dia_mes || formatDateBr(dia.data).slice(0, 2);

            const dotColor =
              hasPendingAjuste || isIncomplete
                ? 'bg-amber-500'
                : isJustified
                ? 'bg-indigo-500'
                : hasBatidas
                ? 'bg-emerald-500'
                : isMissingWeekday
                ? 'bg-red-400'
                : 'bg-slate-200';

            return (
              <button
                key={dia.data}
                type="button"
                onClick={() => setSelectedDate(dia.data)}
                className={`min-h-[68px] sm:min-h-[86px] p-2 sm:p-2.5 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer relative ${
                  isSelected
                    ? 'ring-2 ring-slate-900 border-slate-900 bg-white shadow-md'
                    : dia.is_hoje
                    ? 'bg-emerald-50/70 border-emerald-300 hover:border-emerald-400'
                    : isJustified
                    ? 'bg-indigo-50/40 border-indigo-200/90 hover:border-indigo-300 hover:shadow-xs'
                    : hasBatidas
                    ? 'bg-white border-emerald-200/80 hover:border-emerald-300 hover:shadow-xs'
                    : dia.fim_de_semana || dia.is_futuro
                    ? 'bg-slate-50/60 border-slate-200/60 text-slate-400 hover:bg-slate-50'
                    : 'bg-white border-slate-200/80 hover:border-slate-300'
                }`}
              >
                {/* Topo da Célula: Número do Dia + Indicador */}
                <div className="flex items-center justify-between w-full gap-1">
                  <span
                    className={`text-xs sm:text-sm font-black font-mono tabular-nums leading-none ${
                      dia.is_hoje
                        ? 'text-emerald-700'
                        : isJustified
                        ? 'text-indigo-900'
                        : dia.fim_de_semana && !hasBatidas
                        ? 'text-slate-400'
                        : 'text-slate-800'
                    }`}
                  >
                    {diaNum}
                  </span>

                  {dia.is_hoje ? (
                    <span className="px-1 py-0.5 rounded bg-emerald-600 text-white text-[8px] font-black uppercase leading-none">
                      Hoje
                    </span>
                  ) : (
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`}
                    />
                  )}
                </div>

                {/* Rodapé da Célula: Horas ou Resumo Compacto */}
                <div className="w-full space-y-0.5 mt-1">
                  {isJustified ? (
                    <>
                      <div className="text-[10px] sm:text-[11px] font-black font-mono text-indigo-700 tabular-nums truncate">
                        {dia.resumo.horas_trabalhadas_fmt}
                      </div>
                      <div className="hidden sm:block text-[9px] font-black text-indigo-600 truncate">
                        Justificada
                      </div>
                    </>
                  ) : hasBatidas ? (
                    <>
                      <div className="text-[10px] sm:text-[11px] font-black font-mono text-emerald-700 tabular-nums truncate">
                        {dia.resumo.horas_trabalhadas_fmt}
                      </div>
                      <div className="hidden sm:block text-[9px] font-bold text-slate-400 truncate">
                        {batidas.length}{' '}
                        {batidas.length === 1 ? 'batida' : 'batidas'}
                      </div>
                    </>
                  ) : hasPendingAjuste ? (
                    <div className="text-[9px] font-black text-amber-700 bg-amber-100/80 px-1.5 py-0.5 rounded-md truncate">
                      Ajuste pend.
                    </div>
                  ) : isMissingWeekday ? (
                    <div className="hidden sm:block text-[9px] font-bold text-red-400 truncate">
                      Sem registro
                    </div>
                  ) : null}
                </div>
              </button>
            );
          })}
        </div>

        {/* Legenda Integrada ao Rodapé do Calendário */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-center sm:justify-start gap-4 text-[11px] font-bold text-slate-500 flex-wrap">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Com registro
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-indigo-500" />
            Falta justificada
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            Parcial / Ajuste pendente
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-red-400" />
            Sem batida
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-slate-300" />
            Folga / Futuro
          </span>
        </div>
      </div>

      {/* Painel Inspetor do Dia Selecionado */}
      {selectedDia && (
        <div className="bg-white border border-slate-200/90 rounded-3xl p-5 shadow-xs space-y-4 lg:sticky lg:top-24">
          {/* Cabeçalho do Dia */}
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Detalhes do Dia
              </span>
              <h3 className="text-base font-black text-slate-900 mt-0.5 flex items-center gap-2">
                <span>{formatDateBr(selectedDia.data)}</span>
                <span className="text-xs font-bold text-slate-400">
                  ({selectedDia.dia_semana})
                </span>
              </h3>
            </div>

            {selectedJustificativa ? (
              <span className="px-2.5 py-1 rounded-full text-[10px] font-black border bg-indigo-50 text-indigo-700 border-indigo-200">
                Falta Justificada
              </span>
            ) : (
              <span
                className={`px-2.5 py-1 rounded-full text-[10px] font-black border ${
                  STATUS_DIA_META[selectedDia.resumo.status_dia]?.badgeClass ??
                  'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                {STATUS_DIA_META[selectedDia.resumo.status_dia]?.label ??
                  selectedDia.resumo.status_dia}
              </span>
            )}
          </div>

          {/* Banner de Falta Justificada / Abono */}
          {selectedJustificativa && (
            <div className="rounded-2xl bg-indigo-50/80 border border-indigo-200/90 p-3 flex items-start gap-2.5">
              <FileCheck2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <span className="block text-[10px] font-black uppercase tracking-wider text-indigo-700">
                  Ausência Abonada pela Administração
                </span>
                <p className="text-xs font-bold text-indigo-950 mt-0.5 break-words">
                  {selectedJustificativa}
                </p>
              </div>
            </div>
          )}

          {/* Mini Métricas do Dia */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/70 p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-black uppercase text-emerald-700">
                <Clock className="w-3.5 h-3.5" />
                <span>Trabalhado</span>
              </div>
              <div className="text-base font-black font-mono text-emerald-950 mt-0.5 tabular-nums">
                {selectedDia.resumo.horas_trabalhadas_fmt}
              </div>
            </div>

            <div className="rounded-2xl bg-amber-50/70 border border-amber-200/70 p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-black uppercase text-amber-700">
                <Coffee className="w-3.5 h-3.5" />
                <span>Intervalo</span>
              </div>
              <div className="text-base font-black font-mono text-amber-950 mt-0.5 tabular-nums">
                {selectedDia.resumo.intervalo_fmt}
              </div>
            </div>
          </div>

          {/* Lista de Batidas do Dia */}
          <div className="space-y-2">
            <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400">
              Marcações Registradas ({selectedDia.resumo.batidas.length})
            </span>

            {selectedDia.resumo.batidas.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-400">
                {selectedDia.is_futuro
                  ? 'Data futura sem registros.'
                  : selectedDia.fim_de_semana
                  ? 'Fim de semana sem marcações registradas.'
                  : 'Nenhuma batida registrada nesta data.'}
              </div>
            ) : (
              <div className="space-y-2">
                {selectedDia.resumo.batidas.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-lg border text-[10px] font-black ${
                            TIPO_BATIDA_BADGE[b.tipo]
                          }`}
                        >
                          {TIPO_BATIDA_LABELS[b.tipo]}
                        </span>
                        <span className="text-sm font-black font-mono text-slate-900 tabular-nums">
                          {b.hora_completa}
                        </span>
                      </div>
                      <p className="text-[10px] font-medium text-slate-400 mt-0.5 truncate">
                        {ORIGEM_BATIDA_LABELS[b.origem] ?? b.origem}
                        {b.observacao ? ` • ${b.observacao}` : ''}
                      </p>
                    </div>

                    {mode === 'admin' ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onEditBatidaAdmin(b)}
                          title="Editar batida"
                          className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteBatidaAdmin(b)}
                          title="Excluir batida"
                          className="p-1.5 rounded-xl bg-white border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : !selectedDia.is_futuro ? (
                      <button
                        type="button"
                        onClick={() =>
                          onRequestAjusteSelf(selectedDia, b.tipo, b)
                        }
                        className="px-2.5 py-1 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-[10px] font-bold text-slate-600 shrink-0 cursor-pointer"
                      >
                        Corrigir
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Solicitações de Ajuste vinculadas a este dia */}
          {selectedAjustes.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400">
                Solicitações de Ajuste neste Dia
              </span>
              {selectedAjustes.map((aj) => (
                <div
                  key={aj.id}
                  className="rounded-xl bg-amber-50/60 border border-amber-200/80 p-2.5 text-[11px] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-black text-slate-800 flex items-center gap-1.5">
                      <FileClock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>
                        {TIPO_BATIDA_SHORT[aj.tipo_batida]}{' '}
                        {aj.horario_solicitado.slice(0, 5)}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 truncate">
                      {aj.motivo}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase shrink-0 ${
                      aj.status === 'aprovado'
                        ? 'bg-emerald-100 text-emerald-800'
                        : aj.status === 'recusado'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-200/70 text-amber-900'
                    }`}
                  >
                    {aj.status}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* CTAs Principais do Dia */}
          {mode === 'self' ? (
            !selectedDia.is_futuro && (
              <button
                type="button"
                onClick={() =>
                  onRequestAjusteSelf(
                    selectedDia,
                    selectedDia.resumo.proxima_batida
                  )
                }
                className="w-full py-3 px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <FilePlus2 className="w-4 h-4 text-amber-400" />
                <span>Solicitar Ajuste neste Dia</span>
              </button>
            )
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() =>
                  onAddBatidaAdmin(
                    selectedDia,
                    selectedDia.resumo.proxima_batida,
                    'single'
                  )
                }
                className="w-full py-3 px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4 text-emerald-400" />
                <span>Incluir Batida neste Dia</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onAddBatidaAdmin(selectedDia, 'entrada', 'justified')
                }
                className="w-full py-2.5 px-4 rounded-2xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/90 text-indigo-800 text-xs font-black flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <FileCheck2 className="w-4 h-4 text-indigo-600" />
                <span>Lançar Falta Justificada (4 Batidas)</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
