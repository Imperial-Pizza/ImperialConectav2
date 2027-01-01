'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  FileText,
  X,
} from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import type {
  RelatorioMontadorComandaDetalhe,
  RelatorioRankingItem,
} from '@/features/producao/types';
import { formatDateBr } from '../../utils/producaoReportHelpers';

interface MontadorComandasModalProps {
  montador: RelatorioRankingItem | null;
  onClose: () => void;
}

interface DiaAgrupado {
  data: string;
  comandas: RelatorioMontadorComandaDetalhe[];
  totalPizzasEq: number;
  totalErros: number;
}

export function MontadorComandasModal({
  montador,
  onClose,
}: MontadorComandasModalProps) {
  const [filtro, setFiltro] = useState<'todas' | 'erros'>('todas');
  const [diasAbertos, setDiasAbertos] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!montador) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [montador, onClose]);

  const comandas = useMemo(() => montador?.comandasDetalhe ?? [], [montador]);

  const comandasComErroCount = useMemo(
    () => comandas.filter((c) => c.erros.length > 0).length,
    [comandas],
  );

  const diasAgrupados = useMemo<DiaAgrupado[]>(() => {
    const filtradas =
      filtro === 'erros' ? comandas.filter((c) => c.erros.length > 0) : comandas;

    const map = new Map<string, RelatorioMontadorComandaDetalhe[]>();
    for (const c of filtradas) {
      const key = c.dataReferencia || 'Sem data';
      const list = map.get(key) ?? [];
      list.push(c);
      map.set(key, list);
    }

    return Array.from(map.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([data, lista]) => ({
        data,
        comandas: [...lista].sort((a, b) => a.numeroComanda - b.numeroComanda),
        totalPizzasEq: Number(
          lista.reduce((acc, item) => acc + item.pizzasEquivalentes, 0).toFixed(2),
        ),
        totalErros: lista.reduce((acc, item) => acc + item.erros.length, 0),
      }));
  }, [comandas, filtro]);

  useEffect(() => {
    setFiltro('todas');
    // Abre apenas o dia mais recente por padrão para manter o modal compacto
    const primeiroDia = diasAgrupados[0]?.data;
    setDiasAbertos(primeiroDia ? { [primeiroDia]: true } : {});
  }, [montador]);

  const toggleDia = (data: string) => {
    setDiasAbertos((prev) => ({ ...prev, [data]: !prev[data] }));
  };

  if (!montador) return null;

  return (
    <Portal>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Comandas de ${montador.montadorNome}`}
          className="w-full max-w-xl max-h-[82vh] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
        >
          {/* Cabeçalho */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/70 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-slate-900 truncate">
                  {montador.montadorNome}
                </h2>
                <p className="text-xs text-slate-500 tabular-nums">
                  {montador.comandas} {montador.comandas === 1 ? 'comanda' : 'comandas'} ·{' '}
                  {montador.pizzasEquivalentes} pizzas eq. · {montador.erros}{' '}
                  {montador.erros === 1 ? 'erro' : 'erros'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar detalhes"
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Barra de filtro */}
          <div className="px-5 py-2.5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2 shrink-0">
            <div className="inline-flex items-center bg-slate-200/60 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setFiltro('todas')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer tabular-nums ${
                  filtro === 'todas'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Todas ({comandas.length})
              </button>
              <button
                type="button"
                onClick={() => setFiltro('erros')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer tabular-nums ${
                  filtro === 'erros'
                    ? 'bg-white text-red-600 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Com erro ({comandasComErroCount})
              </button>
            </div>

            <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
              {diasAgrupados.length}{' '}
              {diasAgrupados.length === 1 ? 'dia' : 'dias'}
            </span>
          </div>

          {/* Lista compacta por dia */}
          <div className="p-4 overflow-y-auto space-y-2.5 flex-1">
            {diasAgrupados.length === 0 ? (
              <div className="py-10 text-center space-y-1.5">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                <p className="text-sm font-bold text-slate-700">
                  {filtro === 'erros'
                    ? 'Nenhuma comanda com erro neste período'
                    : 'Nenhuma comanda registrada neste período'}
                </p>
              </div>
            ) : (
              diasAgrupados.map((dia) => {
                const aberto = filtro === 'erros' ? true : Boolean(diasAbertos[dia.data]);
                const comandasNormais = dia.comandas.filter((c) => c.erros.length === 0);
                const comandasComErro = dia.comandas.filter((c) => c.erros.length > 0);

                return (
                  <div
                    key={dia.data}
                    className="rounded-xl border border-slate-200/80 overflow-hidden bg-white"
                  >
                    <button
                      type="button"
                      onClick={() => toggleDia(dia.data)}
                      className="w-full px-3.5 py-2.5 bg-slate-50/80 hover:bg-slate-100/70 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-xs font-bold text-slate-800 tabular-nums">
                          {dia.data === 'Sem data' ? dia.data : formatDateBr(dia.data)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 tabular-nums">
                        <span>
                          <strong className="text-slate-800">{dia.comandas.length}</strong>{' '}
                          {dia.comandas.length === 1 ? 'com.' : 'coms.'}
                        </span>
                        <span>·</span>
                        <span>
                          <strong className="text-emerald-700">{dia.totalPizzasEq}</strong>{' '}
                          eq.
                        </span>
                        {dia.totalErros > 0 && (
                          <>
                            <span>·</span>
                            <span className="text-red-600 font-bold">
                              {dia.totalErros} {dia.totalErros === 1 ? 'erro' : 'erros'}
                            </span>
                          </>
                        )}
                        <ChevronDown
                          className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                            aberto ? 'rotate-180' : ''
                          }`}
                        />
                      </div>
                    </button>

                    {aberto && (
                      <div className="p-3 border-t border-slate-100 space-y-2.5">
                        {comandasNormais.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {comandasNormais.map((c) => (
                              <span
                                key={c.id}
                                title={`${c.pizzasEquivalentes} eq. · ${c.pontosRanking} pts`}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-50 border border-slate-200/80 text-[11px] tabular-nums"
                              >
                                <strong className="text-slate-800">#{c.numeroComanda}</strong>
                                <span className="text-slate-400">({c.pizzasEquivalentes} eq)</span>
                              </span>
                            ))}
                          </div>
                        )}

                        {comandasComErro.length > 0 && (
                          <div className="space-y-1.5">
                            {comandasComErro.map((c) => (
                              <div
                                key={c.id}
                                className="rounded-lg border border-red-200/90 bg-red-50/50 px-2.5 py-2 text-[11px] space-y-1"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-black text-red-700 tabular-nums">
                                    Comanda #{c.numeroComanda}
                                  </span>
                                  <span className="text-red-600/80 font-semibold tabular-nums">
                                    {c.pizzasEquivalentes} eq. · {c.pontosRanking} pts
                                  </span>
                                </div>
                                {c.erros.map((err, idx) => (
                                  <div
                                    key={idx}
                                    className="flex items-start gap-1.5 text-red-700"
                                  >
                                    <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5 text-red-600" />
                                    <span className="min-w-0">
                                      <strong>{err.tipoErro}</strong>
                                      {err.descricao ? ` — ${err.descricao}` : ''}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
}
