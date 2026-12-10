'use client';

import {
  CheckCircle2,
  Clock,
  FileClock,
  FilePlus2,
  XCircle,
} from 'lucide-react';
import {
  TIPO_BATIDA_BADGE,
  TIPO_BATIDA_LABELS,
  formatDateBr,
} from '../../utils/pontoFormatters';
import type { AjustePonto } from '../../types';

interface EspelhoAjustesListProps {
  mode: 'self' | 'admin';
  ajustes: AjustePonto[];
  onOpenNewAjuste?: () => void;
}

const ACAO_LABELS: Record<AjustePonto['acao'], string> = {
  incluir: 'Inclusão de Batida',
  editar: 'Correção de Horário',
  excluir: 'Exclusão de Batida',
};

export function EspelhoAjustesList({
  mode,
  ajustes,
  onOpenNewAjuste,
}: EspelhoAjustesListProps) {
  if (ajustes.length === 0) {
    return (
      <div className="bg-white border border-slate-200/90 rounded-3xl p-10 text-center space-y-3 shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 text-slate-400 flex items-center justify-center mx-auto">
          <FileClock className="w-6 h-6" />
        </div>
        <div className="space-y-1 max-w-md mx-auto">
          <h3 className="text-sm font-black text-slate-900">
            Nenhuma solicitação de ajuste encontrada
          </h3>
          <p className="text-xs text-slate-500">
            {mode === 'self'
              ? 'Esqueceu de bater o ponto ou registrou o horário errado? Solicite o ajuste para aprovação do Administrativo.'
              : 'Este colaborador não possui solicitações de ajuste registradas.'}
          </p>
        </div>
        {mode === 'self' && onOpenNewAjuste && (
          <button
            type="button"
            onClick={onOpenNewAjuste}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black shadow-sm transition-all cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4 text-amber-400" />
            <span>Nova Solicitação de Ajuste</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200/90 rounded-3xl shadow-xs overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50/60">
        <div>
          <h3 className="text-sm font-black text-slate-900">
            Histórico de Solicitações de Ajuste ({ajustes.length})
          </h3>
          <p className="text-[11px] text-slate-500">
            Acompanhe o status de análise pelo Departamento Administrativo
          </p>
        </div>

        {mode === 'self' && onOpenNewAjuste && (
          <button
            type="button"
            onClick={onOpenNewAjuste}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5 text-amber-400" />
            <span>Novo Ajuste</span>
          </button>
        )}
      </div>

      <div className="divide-y divide-slate-100">
        {ajustes.map((aj) => {
          const StatusIcon =
            aj.status === 'aprovado'
              ? CheckCircle2
              : aj.status === 'recusado'
              ? XCircle
              : Clock;

          return (
            <div
              key={aj.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/50 transition-colors"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black text-slate-900 font-mono">
                    {formatDateBr(aj.data_referencia)} às{' '}
                    {aj.horario_solicitado.slice(0, 5)}
                  </span>

                  <span
                    className={`px-2 py-0.5 rounded-lg border text-[10px] font-black ${
                      TIPO_BATIDA_BADGE[aj.tipo_batida]
                    }`}
                  >
                    {TIPO_BATIDA_LABELS[aj.tipo_batida]}
                  </span>

                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                    {ACAO_LABELS[aj.acao] ?? aj.acao}
                  </span>
                </div>

                <p className="text-xs text-slate-600">
                  <strong className="text-slate-700">Justificativa:</strong>{' '}
                  {aj.motivo}
                </p>

                {(aj.avaliado_por || aj.resposta_admin) && (
                  <p className="text-[11px] text-slate-400">
                    {aj.avaliado_por && (
                      <>
                        Avaliado por{' '}
                        <strong className="text-slate-600">
                          {aj.avaliado_por}
                        </strong>
                      </>
                    )}
                    {aj.resposta_admin ? ` • "${aj.resposta_admin}"` : ''}
                  </p>
                )}
              </div>

              <span
                className={`self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-black uppercase border shrink-0 ${
                  aj.status === 'aprovado'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : aj.status === 'recusado'
                    ? 'bg-red-50 text-red-600 border-red-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                <StatusIcon className="w-3.5 h-3.5" />
                <span>{aj.status}</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
