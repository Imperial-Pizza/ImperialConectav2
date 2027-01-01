'use client';

import { useMemo, useState } from 'react';
import {
  Award,
  Crown,
  Eye,
  Loader2,
} from 'lucide-react';
import { producaoApi } from '@/features/producao/apis/producaoApi';
import type { RelatorioRankingItem, RelatorioRankingResponse } from '@/features/producao/types';
import { useProducaoReport } from '../../hooks/useProducaoReport';
import { MontadorComandasModal } from './MontadorComandasModal';
import { ProducaoReportShell } from './ProducaoReportShell';

function getInitials(nome: string): string {
  const parts = nome.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getRankBadgeStyle(posicao: number): string {
  switch (posicao) {
    case 1:
      return 'bg-amber-100 text-amber-800 border-amber-300 shadow-2xs';
    case 2:
      return 'bg-slate-100 text-slate-700 border-slate-300';
    case 3:
      return 'bg-orange-50 text-orange-700 border-orange-200';
    default:
      return 'bg-slate-50 text-slate-500 border-slate-200/80';
  }
}

function getPodiumAccentBar(posicao: number): string {
  switch (posicao) {
    case 1:
      return 'bg-amber-400';
    case 2:
      return 'bg-slate-400';
    case 3:
      return 'bg-orange-400';
    default:
      return 'bg-blue-500';
  }
}

function getPodiumRankPill(posicao: number): string {
  switch (posicao) {
    case 1:
      return 'bg-amber-50 text-amber-700 border-amber-200/80';
    case 2:
      return 'bg-slate-100 text-slate-700 border-slate-200';
    case 3:
      return 'bg-orange-50 text-orange-700 border-orange-200/80';
    default:
      return 'bg-slate-50 text-slate-600 border-slate-200/80';
  }
}

function getAccuracyTone(taxa: number): {
  bar: string;
  text: string;
  pill: string;
} {
  if (taxa >= 95) {
    return {
      bar: 'bg-emerald-500',
      text: 'text-emerald-700',
      pill: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
    };
  }
  if (taxa >= 85) {
    return {
      bar: 'bg-amber-500',
      text: 'text-amber-700',
      pill: 'bg-amber-50 text-amber-700 border-amber-200/70',
    };
  }
  return {
    bar: 'bg-red-500',
    text: 'text-red-700',
    pill: 'bg-red-50 text-red-700 border-red-200/70',
  };
}

function formatNumCell(val: number) {
  if (val === 0) {
    return <span className="text-slate-300 font-medium">0</span>;
  }
  return <span className="text-slate-700 font-semibold">{val}</span>;
}

export function ProducaoRankingPanel() {
  const {
    dataInicio,
    dataFim,
    setDataInicio,
    setDataFim,
    dados,
    isLoading,
    lastUpdatedAt,
  } = useProducaoReport<RelatorioRankingResponse>(
    producaoApi.relatorioRanking,
    'Erro ao carregar ranking da cozinha',
  );

  const [busca, setBusca] = useState('');
  const [montadorSelecionado, setMontadorSelecionado] = useState<RelatorioRankingItem | null>(
    null,
  );

  const rankingFiltrado = useMemo(() => {
    if (!dados?.ranking) return [];
    const termo = busca.trim().toLowerCase();
    if (!termo) return dados.ranking;
    return dados.ranking.filter((r) => r.montadorNome.toLowerCase().includes(termo));
  }, [dados, busca]);

  const top5 = useMemo(() => dados?.ranking.slice(0, 5) ?? [], [dados]);

  const metricasExtras = useMemo(() => {
    if (!dados) return null;
    const { totais, ranking } = dados;
    const mediaPizzasPorComanda =
      totais.comandas > 0 ? (totais.pizzasEquivalentes / totais.comandas).toFixed(1) : '0.0';
    const taxaAcertoMedia =
      ranking.length > 0
        ? (ranking.reduce((acc, item) => acc + item.taxaAcerto, 0) / ranking.length).toFixed(1)
        : '100.0';
    const totalEspeciais =
      totais.vulcao +
      totais.esfirras +
      totais.doces +
      totais.batataRecheada +
      totais.macarrao +
      totais.recheios;

    return {
      mediaPizzasPorComanda,
      taxaAcertoMedia,
      totalEspeciais,
    };
  }, [dados]);

  return (
    <div className="space-y-5">
      {/* 1ª Sessão: Destaques do Período (Top 5) */}
      {!isLoading && dados && top5.length > 0 && (
        <section
          aria-label="Destaques do período — Top 5"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5"
        >
          {top5.map((item: RelatorioRankingItem) => {
            const accTone = getAccuracyTone(item.taxaAcerto);
            return (
              <div
                key={item.montadorId || item.montadorNome}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.05)] overflow-hidden flex flex-col justify-between transition-shadow hover:shadow-md"
              >
                <div className={`h-1 w-full ${getPodiumAccentBar(item.posicao)}`} />

                <div className="p-4 flex flex-col justify-between gap-4 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-extrabold tabular-nums ${getPodiumRankPill(
                        item.posicao,
                      )}`}
                    >
                      {item.posicao === 1 && <Crown className="w-3 h-3" />}
                      <span>{item.posicao}º Lugar</span>
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold tabular-nums ${accTone.pill}`}
                    >
                      {item.taxaAcerto}% acerto
                    </span>
                  </div>

                  <div className="min-w-0">
                    <p className="text-[15px] font-black text-slate-900 truncate leading-snug">
                      {item.montadorNome}
                    </p>
                    <p className="text-xs font-medium text-slate-400 tabular-nums mt-0.5">
                      {item.comandas} {item.comandas === 1 ? 'comanda' : 'comandas'} · {item.erros}{' '}
                      {item.erros === 1 ? 'erro' : 'erros'}
                      {typeof item.diasTrabalhados === 'number' && (
                        <>
                          {' '}· {item.diasTrabalhados}{' '}
                          {item.diasTrabalhados === 1 ? 'dia trab.' : 'dias trab.'}
                        </>
                      )}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 divide-x divide-slate-100 pt-3 border-t border-slate-100">
                    <div className="pr-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Pontos
                      </span>
                      <span className="text-xl font-black text-blue-700 tabular-nums leading-tight">
                        {item.pontosRanking}
                      </span>
                    </div>
                    <div className="pl-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Pizzas Eq.
                      </span>
                      <span className="text-xl font-black text-emerald-700 tabular-nums leading-tight">
                        {item.pizzasEquivalentes}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Cabeçalho + Pesquisa + Período */}
      <ProducaoReportShell
        icon={<Award className="w-5 h-5" />}
        iconClassName="bg-amber-50 text-amber-600 border-amber-200/80"
        title="Produção & Ranking da Cozinha"
        subtitle="Desempenho por montador, pizzas equivalentes, pontos de ranking e mix de especiais."
        dataInicio={dataInicio}
        dataFim={dataFim}
        onDataInicioChange={setDataInicio}
        onDataFimChange={setDataFim}
        lastUpdatedAt={lastUpdatedAt}
        search={busca}
        onSearchChange={setBusca}
        searchPlaceholder="Buscar montador pelo nome..."
      />

      {/* Lista Padrão de Classificação */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-14 shadow-xs flex flex-col items-center justify-center gap-2">
          <Loader2 className="w-7 h-7 animate-spin text-slate-400" />
          <span className="text-xs font-medium text-slate-400">
            Carregando ranking da cozinha...
          </span>
        </div>
      ) : !dados || dados.ranking.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-14 shadow-xs text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Award className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-slate-700">
            Nenhuma produção registrada
          </p>
          <p className="text-xs text-slate-500">
            Tente selecionar outro período para visualizar o desempenho da equipe.
          </p>
        </div>
      ) : rankingFiltrado.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-12 shadow-xs text-center text-sm text-slate-500">
          Nenhum montador encontrado para &ldquo;{busca}&rdquo;.
        </div>
      ) : (
        <div className="space-y-3">
          {rankingFiltrado.map((r) => {
            const accTone = getAccuracyTone(r.taxaAcerto);
            return (
              <div
                key={r.montadorId || r.montadorNome}
                className="bg-white px-4 py-3.5 sm:px-5 sm:py-4 rounded-2xl border border-slate-200/90 hover:border-slate-300 shadow-xs hover:shadow-sm transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-6">
                  {/* Bloco Esquerdo: Posição + Nome + Mix de Produção */}
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-black tabular-nums shrink-0 ${getRankBadgeStyle(
                          r.posicao,
                        )}`}
                      >
                        {r.posicao === 1 && <Crown className="w-3 h-3" />}
                        <span>{r.posicao}º</span>
                      </span>
                      <span className="text-sm sm:text-[15px] font-bold text-slate-900 truncate">
                        {r.montadorNome}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold tabular-nums shrink-0 ${accTone.pill}`}
                      >
                        {r.taxaAcerto}% acerto
                      </span>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500 tabular-nums">
                      <span className="px-2.5 py-0.5 rounded-lg bg-slate-100/90 text-slate-800 font-bold">
                        {r.comandas} {r.comandas === 1 ? 'comanda' : 'comandas'}
                      </span>
                      <span>·</span>
                      <span>
                        <strong className="text-slate-700">{r.pizzasBase}</strong> pizzas base
                      </span>
                      {typeof r.diasTrabalhados === 'number' && (
                        <>
                          <span>·</span>
                          <span>
                            <strong className="text-slate-700">{r.diasTrabalhados}</strong>{' '}
                            {r.diasTrabalhados === 1 ? 'dia trab.' : 'dias trab.'}
                          </span>
                        </>
                      )}
                      {r.vulcao > 0 && (
                        <>
                          <span>·</span>
                          <span>
                            <strong className="text-purple-700">{r.vulcao}</strong> vulcão
                          </span>
                        </>
                      )}
                      {r.esfirras > 0 && (
                        <>
                          <span>·</span>
                          <span>
                            <strong className="text-amber-700">{r.esfirras}</strong> esfirras
                          </span>
                        </>
                      )}
                      {r.doces > 0 && (
                        <>
                          <span>·</span>
                          <span>
                            <strong className="text-rose-700">{r.doces}</strong> doces
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Bloco Direito: Pontos + Pizzas Eq. + Erros */}
                  <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-5 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0">
                    <div className="text-left sm:text-right tabular-nums">
                      <p className="text-sm sm:text-base font-black text-blue-700 leading-tight">
                        {r.pontosRanking} pts
                      </p>
                      <p className="text-xs font-semibold text-emerald-700 mt-0.5">
                        {r.pizzasEquivalentes} pizzas eq.
                      </p>
                    </div>

                    <div className="hidden sm:block h-8 w-px bg-slate-100" aria-hidden="true" />

                    <button
                      type="button"
                      onClick={() => setMontadorSelecionado(r)}
                      title={`Visualizar comandas de ${r.montadorNome}`}
                      aria-label={`Visualizar comandas de ${r.montadorNome}`}
                      className="relative w-9 h-9 rounded-xl border border-slate-200/80 bg-slate-50/80 hover:bg-slate-100 text-slate-600 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      {r.erros > 0 && (
                        <span
                          className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-white"
                          title={`${r.erros} ${r.erros === 1 ? 'erro' : 'erros'}`}
                        />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <MontadorComandasModal
        montador={montadorSelecionado}
        onClose={() => setMontadorSelecionado(null)}
      />
    </div>
  );
}
