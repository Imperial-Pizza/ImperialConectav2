'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { producaoApi } from '../apis/producaoApi';
import type {
  Comanda,
  ComandaErro,
  ComandaFormPayload,
  ComandaStatus,
  LiberacaoCozinha,
  MetricasProducao,
  Montador,
  TurnoCozinha,
} from '../types';
import { calcularSequenciaComandas } from '../utils/sequencia';

const POLL_INTERVAL_MS = 30_000;

function getDefaultCompetencia(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function useProducao() {
  const [competencia, setCompetencia] = useState<string>(getDefaultCompetencia);
  const [turno, setTurno] = useState<TurnoCozinha | null>(null);
  const [liberacao, setLiberacao] = useState<LiberacaoCozinha | null>(null);
  const [comandas, setComandas] = useState<Comanda[]>([]);
  const [montadores, setMontadores] = useState<Montador[]>([]);
  const [erros, setErros] = useState<ComandaErro[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [busca, setBusca] = useState('');
  const [statusFiltro, setStatusFiltro] = useState<ComandaStatus | 'todos'>('todos');
  const [montadorFiltro, setMontadorFiltro] = useState<string>('todos');

  const carregar = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setIsLoading(true);
        const res = await producaoApi.carregarOperacao(competencia);
        setTurno(res.turno);
        setLiberacao(res.liberacao ?? res.turno?.liberacao ?? null);
        setComandas(res.comandas);
        setMontadores(res.montadores);
        setErros(res.erros);
      } catch (err) {
        if (!silent) {
          toast.error(
            err instanceof Error ? err.message : 'Erro ao carregar operação da cozinha',
          );
        }
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [competencia],
  );

  useEffect(() => {
    void carregar(false);
  }, [carregar]);

  // Atualização automática a cada 30s + ao voltar o foco para a aba (detecta batida de ponto de montador)
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void carregar(true);
      }
    }, POLL_INTERVAL_MS);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void carregar(true);
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [carregar]);

  const metricas = useMemo<MetricasProducao>(() => {
    return comandas.reduce<MetricasProducao>(
      (acc, cmd) => {
        if (cmd.status === 'cancelada') return acc;
        acc.totalComandas += 1;
        acc.totalPizzas += cmd.pizzasEquivalentes;
        if (cmd.status === 'no_forno') acc.noForno += 1;
        acc.vulcao += cmd.especiais.vulcao;
        acc.esfirras += cmd.especiais.esfirras;
        acc.doces += cmd.especiais.doce;
        acc.erros += cmd.errosCount;
        return acc;
      },
      { totalComandas: 0, totalPizzas: 0, noForno: 0, vulcao: 0, esfirras: 0, doces: 0, erros: 0 },
    );
  }, [comandas]);

  const sequencia = useMemo(() => calcularSequenciaComandas(comandas), [comandas]);

  const comandasFiltradas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    const list = comandas.filter((cmd) => {
      if (statusFiltro !== 'todos' && cmd.status !== statusFiltro) return false;
      if (montadorFiltro !== 'todos' && cmd.montadorId !== montadorFiltro) return false;
      if (q) {
        const matchNumero = String(cmd.numero).includes(q);
        const matchMontador = cmd.montadorNome.toLowerCase().includes(q);
        const matchObs = (cmd.observacao || '').toLowerCase().includes(q);
        if (!matchNumero && !matchMontador && !matchObs) return false;
      }
      return true;
    });

    const ordemStatus: Record<ComandaStatus, number> = {
      no_forno: 0,
      na_cozinha: 1,
      finalizada: 2,
      cancelada: 3,
    };

    return [...list].sort((a, b) => {
      const diffStatus = ordemStatus[a.status] - ordemStatus[b.status];
      if (diffStatus !== 0) return diffStatus;
      return a.numero - b.numero;
    });
  }, [comandas, busca, statusFiltro, montadorFiltro]);

  const registrarComandas = useCallback(async (payload: ComandaFormPayload) => {
    const novas = await producaoApi.registrarComandas(payload);
    setComandas((prev) => [...novas, ...prev]);
    return novas;
  }, []);

  const avancarStatus = useCallback(async (id: string) => {
    try {
      const updated = await producaoApi.avancarStatus(id);
      setComandas((prev) => prev.map((c) => (c.id === id ? updated : c)));
      toast.success(
        updated.status === 'no_forno'
          ? `Comanda #${updated.numero} entrou no forno`
          : `Comanda #${updated.numero} finalizada`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao avançar status');
      void carregar(true);
    }
  }, [carregar]);

  const atribuirMontador = useCallback(async (id: string, montador: Montador) => {
    const updated = await producaoApi.atualizarComanda(id, {
      montadorId: montador.id,
      montadorNome: montador.nome,
    });
    setComandas((prev) => prev.map((c) => (c.id === id ? updated : c)));
    toast.success(`Montador atualizado para ${montador.nome}`);
  }, []);

  const editarComanda = useCallback(
    async (
      id: string,
      patch: Partial<
        Pick<Comanda, 'montadorId' | 'montadorNome' | 'qtdPizzas' | 'observacao' | 'especiais'>
      >,
    ) => {
      const updated = await producaoApi.atualizarComanda(id, patch);
      setComandas((prev) => prev.map((c) => (c.id === id ? updated : c)));
      return updated;
    },
    [],
  );

  const registrarErro = useCallback(
    async (comandaId: string, tipoErro: string, descricao?: string) => {
      const erro = await producaoApi.registrarErro(comandaId, tipoErro, descricao);
      setErros((prev) => [erro, ...prev]);
      setComandas((prev) =>
        prev.map((c) => (c.id === comandaId ? { ...c, errosCount: c.errosCount + 1 } : c)),
      );
      toast.error(`Erro registrado na comanda #${erro.numeroComanda}`);
    },
    [],
  );

  const encerrarCozinha = useCallback(async (observacoes?: string) => {
    try {
      const updated = await producaoApi.encerrarCozinha(observacoes);
      setTurno(updated);
      if (updated.liberacao) setLiberacao(updated.liberacao);
      toast.success('Turno da cozinha encerrado com sucesso');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao encerrar cozinha');
    }
  }, []);

  const reabrirCozinha = useCallback(async () => {
    try {
      const updated = await producaoApi.reabrirCozinha();
      setTurno(updated);
      if (updated.liberacao) setLiberacao(updated.liberacao);
      toast.success('Turno da cozinha reaberto');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Não foi possível reabrir a cozinha');
    }
  }, []);

  return {
    competencia,
    setCompetencia,
    turno,
    liberacao,
    comandas: comandasFiltradas,
    totalComandasBruto: comandas.length,
    montadores,
    erros,
    metricas,
    sequencia,
    isLoading,
    busca,
    setBusca,
    statusFiltro,
    setStatusFiltro,
    montadorFiltro,
    setMontadorFiltro,
    registrarComandas,
    avancarStatus,
    atribuirMontador,
    editarComanda,
    registrarErro,
    encerrarCozinha,
    reabrirCozinha,
    recarregar: () => carregar(false),
  };
}
