'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { producaoApi } from '../apis/producaoApi';
import type {
  Comanda,
  ComandaErro,
  ComandaFormPayload,
  ComandaStatus,
  MetricasProducao,
  Montador,
  TurnoCozinha,
} from '../types';
import { calcularSequenciaComandas } from '../utils/sequencia';

function getDefaultCompetencia(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function useProducao() {
  const [competencia, setCompetencia] = useState<string>(getDefaultCompetencia);
  const [turno, setTurno] = useState<TurnoCozinha | null>(null);
  const [comandas, setComandas] = useState<Comanda[]>([]);
  const [montadores, setMontadores] = useState<Montador[]>([]);
  const [erros, setErros] = useState<ComandaErro[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [busca, setBusca] = useState('');
  const [statusFiltro, setStatusFiltro] = useState<ComandaStatus | 'todos'>('todos');
  const [montadorFiltro, setMontadorFiltro] = useState<string>('todos');

  const carregar = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await producaoApi.carregarOperacao(competencia);
      setTurno(res.turno);
      setComandas(res.comandas);
      setMontadores(res.montadores);
      setErros(res.erros);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao carregar operação da cozinha');
    } finally {
      setIsLoading(false);
    }
  }, [competencia]);

  useEffect(() => {
    carregar();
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

    // Regra operacional: "No forno aparecem primeiro", depois "Na cozinha", depois finalizadas.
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
    toast.success(
      novas.length > 1
        ? `${novas.length} comandas registradas!`
        : `Comanda #${novas[0].numero} registrada!`,
    );
    return novas;
  }, []);

  const avancarStatus = useCallback(async (id: string) => {
    const updated = await producaoApi.avancarStatus(id);
    setComandas((prev) => prev.map((c) => (c.id === id ? updated : c)));
    toast.success(
      updated.status === 'no_forno'
        ? `Comanda #${updated.numero} entrou no forno`
        : `Comanda #${updated.numero} finalizada`,
    );
  }, []);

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
      patch: Partial<Pick<Comanda, 'montadorId' | 'montadorNome' | 'qtdPizzas' | 'observacao' | 'especiais'>>,
    ) => {
      const updated = await producaoApi.atualizarComanda(id, patch);
      setComandas((prev) => prev.map((c) => (c.id === id ? updated : c)));
      toast.success(`Comanda #${updated.numero} atualizada`);
    },
    [],
  );

  const registrarErro = useCallback(async (comandaId: string, tipoErro: string, descricao?: string) => {
    const erro = await producaoApi.registrarErro(comandaId, tipoErro, descricao);
    setErros((prev) => [erro, ...prev]);
    setComandas((prev) =>
      prev.map((c) => (c.id === comandaId ? { ...c, errosCount: c.errosCount + 1 } : c)),
    );
    toast.error(`Erro registrado na comanda #${erro.numeroComanda}`);
  }, []);

  const encerrarCozinha = useCallback(async (observacoes?: string) => {
    const updated = await producaoApi.encerrarCozinha(observacoes);
    setTurno(updated);
    toast.success('Turno da cozinha encerrado com sucesso');
  }, []);

  const reabrirCozinha = useCallback(async () => {
    const updated = await producaoApi.reabrirCozinha();
    setTurno(updated);
    toast.success('Turno da cozinha reaberto');
  }, []);

  return {
    competencia,
    setCompetencia,
    turno,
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
    recarregar: carregar,
  };
}
