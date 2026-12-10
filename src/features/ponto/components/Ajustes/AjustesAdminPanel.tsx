'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, CheckCircle2, Clock, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { pontoApi } from '../../apis/pontoApi';
import {
  TIPO_BATIDA_BADGE,
  TIPO_BATIDA_LABELS,
  formatDateBr,
} from '../../utils/pontoFormatters';
import type { AjustePonto } from '../../types';

interface AjustesAdminPanelProps {
  ajustes: AjustePonto[];
  loading: boolean;
  statusFiltro: string;
  onChangeStatusFiltro: (s: string) => void;
  onReload: () => Promise<void>;
  onAfterDecision?: () => Promise<void>;
}

export function AjustesAdminPanel({
  ajustes,
  loading,
  statusFiltro,
  onChangeStatusFiltro,
  onReload,
  onAfterDecision,
}: AjustesAdminPanelProps) {
  const [processingId, setProcessingId] = useState<number | null>(null);

  useEffect(() => {
    onReload().catch(() => {});
  }, [statusFiltro]);

  const handleAvaliar = async (
    aj: AjustePonto,
    decisao: 'aprovado' | 'recusado'
  ) => {
    setProcessingId(aj.id);
    try {
      await pontoApi.avaliarAjusteAdmin(aj.id, decisao);
      toast.success(
        decisao === 'aprovado'
          ? `Ajuste de ${aj.colaborador_nome} aprovado e aplicado!`
          : `Solicitação de ${aj.colaborador_nome} recusada.`
      );
      await onReload();
      await onAfterDecision?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao avaliar ajuste.');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-xs">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-red-600">
            Departamento Administrativo • Governança
          </span>
          <h1 className="text-xl font-black text-slate-900 mt-1">
            Aprovação de Ajustes de Ponto
          </h1>
          <p className="text-xs text-slate-500">
            Ao aprovar uma solicitação, a batida é automaticamente inserida ou atualizada no espelho do funcionário.
          </p>
        </div>
      </div>

      {/* Abas de Status */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'pendente', label: 'Pendentes' },
          { id: 'aprovado', label: 'Aprovados' },
          { id: 'recusado', label: 'Recusados' },
          { id: 'todos', label: 'Todos' },
        ].map((tab) => {
          const active = statusFiltro === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeStatusFiltro(tab.id)}
              className={`px-4 py-2 rounded-2xl text-xs font-black transition-all cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Lista de Solicitações */}
      <div className="bg-white border border-slate-200/80 rounded-3xl shadow-xs overflow-hidden">
        {loading && ajustes.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            Carregando solicitações...
          </div>
        ) : ajustes.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
            <p className="text-sm font-black text-slate-800">
              Nenhuma solicitação nesta fila
            </p>
            <p className="text-xs text-slate-500">
              Todas as solicitações de ponto estão em dia.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {ajustes.map((aj) => (
              <div
                key={aj.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/50"
              >
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-black text-slate-900">
                      {aj.colaborador_nome}
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {aj.departamento_nome}
                    </span>
                    <span
                      className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                        TIPO_BATIDA_BADGE[aj.tipo_batida]
                      }`}
                    >
                      {TIPO_BATIDA_LABELS[aj.tipo_batida]}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      Data: <strong>{formatDateBr(aj.data_referencia)}</strong> às{' '}
                      <strong>{aj.horario_solicitado}</strong>
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200/70 rounded-xl px-3 py-2">
                    <strong className="text-slate-700">Motivo:</strong>{' '}
                    {aj.motivo}
                  </p>

                  {aj.avaliado_por && (
                    <p className="text-[11px] text-slate-400">
                      Avaliado por <strong>{aj.avaliado_por}</strong>
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {aj.status === 'pendente' ? (
                    <>
                      <button
                        type="button"
                        disabled={processingId === aj.id}
                        onClick={() => handleAvaliar(aj, 'recusado')}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-black transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                        <span>Recusar</span>
                      </button>

                      <button
                        type="button"
                        disabled={processingId === aj.id}
                        onClick={() => handleAvaliar(aj, 'aprovado')}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-sm transition-colors cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        <span>Aprovar e Lançar</span>
                      </button>
                    </>
                  ) : (
                    <span
                      className={`px-3 py-1.5 rounded-full text-[11px] font-black uppercase ${
                        aj.status === 'aprovado'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-red-50 text-red-600 border border-red-200'
                      }`}
                    >
                      {aj.status}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
