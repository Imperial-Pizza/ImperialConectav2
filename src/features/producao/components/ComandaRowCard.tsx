'use client';

import {
  AlertTriangle,
  Clock,
  Pencil,
  UserPlus,
} from 'lucide-react';
import type { Comanda, ComandaStatus, ViewMode } from '../types';

interface ComandaRowCardProps {
  comanda: Comanda;
  viewMode: ViewMode;
  disabled?: boolean;
  canAvancar?: boolean;
  canEditar?: boolean;
  canRegistrarErro?: boolean;
  onAvancarStatus: (id: string) => void;
  onAtribuirMontador: (comanda: Comanda) => void;
  onEditar: (comanda: Comanda) => void;
  onRegistrarErro: (comanda: Comanda) => void;
}

const STATUS_STYLE: Record<
  ComandaStatus,
  { label: string; badgeClass: string; cmdBoxClass: string; leftAccent: string }
> = {
  na_cozinha: {
    label: 'NA COZINHA',
    badgeClass: 'bg-blue-50 text-blue-600 border-blue-200/70',
    cmdBoxClass: 'bg-slate-50 text-blue-700 border-slate-200',
    leftAccent: 'border-l-4 border-l-blue-500',
  },
  no_forno: {
    label: 'NO FORNO',
    badgeClass: 'bg-orange-50 text-orange-600 border-orange-200/70',
    cmdBoxClass: 'bg-orange-50 text-orange-700 border-orange-200',
    leftAccent: 'border-l-4 border-l-orange-500',
  },
  finalizada: {
    label: 'FINALIZADA',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
    cmdBoxClass: 'bg-emerald-50/70 text-emerald-700 border-emerald-200',
    leftAccent: 'border-l-4 border-l-emerald-500 opacity-85',
  },
  cancelada: {
    label: 'CANCELADA',
    badgeClass: 'bg-slate-100 text-slate-500 border-slate-200',
    cmdBoxClass: 'bg-slate-100 text-slate-500 border-slate-200',
    leftAccent: 'border-l-4 border-l-slate-300 opacity-70',
  },
};

function formatResumoItens(comanda: Comanda): string {
  const parts: string[] = [];
  parts.push(`${comanda.qtdPizzas} ${comanda.qtdPizzas === 1 ? 'pizza' : 'pizzas'}`);
  if (comanda.especiais.vulcao > 0) parts.push(`${comanda.especiais.vulcao} vulcão`);
  if (comanda.especiais.esfirras > 0) parts.push(`${comanda.especiais.esfirras} esfirras`);
  if (comanda.especiais.doce > 0) parts.push(`${comanda.especiais.doce} doce`);
  if (comanda.especiais.batataRecheada > 0)
    parts.push(`${comanda.especiais.batataRecheada} batata`);
  if (comanda.especiais.macarrao > 0) parts.push(`${comanda.especiais.macarrao} macarrão`);
  if (comanda.especiais.recheios > 0) parts.push(`${comanda.especiais.recheios} recheios`);
  return parts.join(' · ');
}

function formatHoraCurta(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function ComandaRowCard({
  comanda,
  viewMode,
  disabled,
  canAvancar = true,
  canEditar = true,
  canRegistrarErro = true,
  onAvancarStatus,
  onAtribuirMontador,
  onEditar,
  onRegistrarErro,
}: ComandaRowCardProps) {
  const style = STATUS_STYLE[comanda.status];
  const canAdvance =
    !disabled &&
    canAvancar &&
    (comanda.status === 'na_cozinha' || comanda.status === 'no_forno');

  const advanceTitle =
    comanda.status === 'na_cozinha'
      ? 'Enviar para o forno'
      : comanda.status === 'no_forno'
        ? 'Finalizar comanda'
        : 'Comanda finalizada';

  const hora = formatHoraCurta(comanda.entrouFornoEm || comanda.createdAt);

  return (
    <article
      className={`bg-white rounded-2xl border border-slate-200/80 ${style.leftAccent} p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)] hover:border-slate-300 hover:shadow-md transition-all flex ${
        viewMode === 'grid'
          ? 'flex-col justify-between gap-4'
          : 'flex-col sm:flex-row sm:items-center justify-between gap-3'
      }`}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <button
          type="button"
          disabled={!canAdvance}
          onClick={() => canAdvance && onAvancarStatus(comanda.id)}
          title={advanceTitle}
          className={`flex flex-col items-center justify-center shrink-0 min-w-[78px] px-2.5 py-2 rounded-xl border transition-all ${
            style.cmdBoxClass
          } ${canAdvance ? 'cursor-pointer hover:scale-[1.03]' : 'cursor-default'}`}
        >
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
            CMD
          </span>
          <span className="text-xl font-extrabold tabular-nums leading-tight">
            {comanda.numero}
          </span>
          <span
            className={`mt-1 px-1.5 py-0.5 rounded-md border text-[9px] font-bold uppercase tracking-wide whitespace-nowrap ${style.badgeClass}`}
          >
            {style.label}
          </span>
        </button>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-bold text-slate-900 truncate">
              {comanda.montadorNome}
            </h3>
            {hora && (
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 tabular-nums">
                <Clock className="w-3 h-3" />
                {hora}
              </span>
            )}
            {comanda.pizzasEquivalentes !== comanda.qtdPizzas && (
              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold tabular-nums">
                {comanda.pizzasEquivalentes} equiv.
              </span>
            )}
            {comanda.errosCount > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200 text-[10px] font-bold">
                <AlertTriangle className="w-3 h-3" />
                {comanda.errosCount} {comanda.errosCount === 1 ? 'erro' : 'erros'}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600 truncate">{formatResumoItens(comanda)}</p>
          {comanda.observacao && (
            <p className="text-xs text-slate-600 bg-amber-50/60 border border-amber-200/70 rounded-lg px-2.5 py-1 mt-1 line-clamp-1">
              {comanda.observacao}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 shrink-0">
        {canEditar && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onAtribuirMontador(comanda)}
            title="Atribuir ou trocar montador"
            className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 border border-purple-200/70 hover:bg-purple-100 disabled:opacity-40 flex items-center justify-center transition-colors cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
          </button>
        )}

        {canEditar && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onEditar(comanda)}
            title="Editar comanda"
            className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 border border-amber-200/70 hover:bg-amber-100 disabled:opacity-40 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
          </button>
        )}

        {canRegistrarErro && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onRegistrarErro(comanda)}
            title="Registrar erro ou ocorrência"
            className="w-10 h-10 rounded-xl bg-red-50 text-red-600 border border-red-200/70 hover:bg-red-100 disabled:opacity-40 flex items-center justify-center transition-colors cursor-pointer"
          >
            <AlertTriangle className="w-4 h-4" />
          </button>
        )}
      </div>
    </article>
  );
}
