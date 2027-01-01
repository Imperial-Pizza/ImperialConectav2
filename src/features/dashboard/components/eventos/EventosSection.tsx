'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';

import { producaoApi } from '@/features/producao/apis/producaoApi';
import { getDefaultMonthRange } from '@/features/relatorios/utils/producaoReportHelpers';
import { EventCarousel } from './EventCarousel';
import { TopMontadores } from './TopMontadores';
import { initialEvents } from './mock';

import type { EventosSectionProps, MontadorRanking } from './types';

export default function EventosSection({
  events = initialEvents,
  topMontadores: propMontadores,
}: EventosSectionProps) {
  const [montadores, setMontadores] = useState<MontadorRanking[]>(propMontadores ?? []);
  const [isLoading, setIsLoading] = useState<boolean>(!propMontadores);

  useEffect(() => {
    if (propMontadores) return;
    let cancelled = false;

    const carregarTop5 = async () => {
      try {
        setIsLoading(true);
        const { inicio, fim } = getDefaultMonthRange();
        const res = await producaoApi.relatorioRanking(inicio, fim);
        if (cancelled) return;
        setMontadores(
          res.ranking.slice(0, 5).map((item) => ({
            rank: item.posicao,
            name: item.montadorNome,
            role: `${item.comandas} ${item.comandas === 1 ? 'comanda' : 'comandas'} · ${item.taxaAcerto}% acerto`,
            count: `${item.pontosRanking} pts`,
          })),
        );
      } catch {
        if (!cancelled) setMontadores([]);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void carregarTop5();
    return () => {
      cancelled = true;
    };
  }, [propMontadores]);

  return (
    <section
      aria-label="Eventos e ranking de montadores"
      className="grid grid-cols-1 gap-6 lg:grid-cols-12 pt-2"
    >
      {/* Carrossel de Eventos com overlay "Em Constante Evolução" */}
      <div className="relative rounded-3xl overflow-hidden lg:col-span-7">
        <div className="filter blur-[5px] opacity-35 select-none pointer-events-none h-full">
          <EventCarousel events={events} />
        </div>

        <div className="absolute inset-0 z-20 flex items-center justify-center p-6 bg-white/45 backdrop-blur-md rounded-3xl border border-slate-200/80">
          <div
            aria-hidden="true"
            className="absolute -top-16 -left-16 w-72 h-72 bg-gradient-to-tr from-red-500/20 via-rose-500/15 to-transparent rounded-full blur-3xl pointer-events-none animate-pulse"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-16 -right-16 w-72 h-72 bg-gradient-to-bl from-amber-500/20 via-orange-500/15 to-transparent rounded-full blur-3xl pointer-events-none animate-pulse"
          />

          <motion.div
            initial={{ scale: 0.96, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            className="relative max-w-md w-full rounded-3xl bg-white/85 backdrop-blur-2xl border border-white/90 p-7 text-center shadow-[0_20px_50px_-15px_rgba(0,0,0,0.08)] space-y-3.5 ring-1 ring-slate-900/5"
          >
            <div className="mx-auto w-12 h-12 rounded-2xl bg-gradient-to-tr from-red-600 via-rose-500 to-amber-500 flex items-center justify-center text-white shadow-xl shadow-red-600/25">
              <Sparkles className="w-6 h-6 animate-pulse" />
            </div>

            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 border border-red-200/80 text-red-600 text-[11px] font-bold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-ping" />
                Em Constante Evolução
              </span>
            </div>

            <h3 className="text-xl font-black text-slate-900 tracking-tight">
              Eventos da Imperial
            </h3>

            <p className="text-sm font-medium text-slate-600 leading-relaxed">
              Em breve você acompanhará aqui os próximos eventos, campanhas e novidades da Imperial Pizza.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Top 5 Montadores ativo com dados reais */}
      <TopMontadores montadores={montadores} isLoading={isLoading} />
    </section>
  );
}
