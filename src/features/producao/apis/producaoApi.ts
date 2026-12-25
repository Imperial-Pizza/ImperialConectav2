import { getToken } from '@/lib/auth';
import type {
  Comanda,
  ComandaErro,
  ComandaFormPayload,
  ComandaStatus,
  Montador,
  TurnoCozinha,
} from '../types';
import { calcularEquivalencia } from '../utils/equivalencia';

const PRODUCAO_API_URL = process.env.NEXT_PUBLIC_PRODUCAO_API_URL || '';
const STORAGE_KEY = 'imperial_producao_local_state_v1';

interface LocalState {
  turno: TurnoCozinha;
  comandas: Comanda[];
  erros: ComandaErro[];
  montadores: Montador[];
}

const DEFAULT_MONTADORES: Montador[] = [
  { id: '1', nome: 'Lucas Regis', ativo: true },
  { id: '2', nome: 'Gabriel Silva', ativo: true },
  { id: '3', nome: 'Matheus Costa', ativo: true },
  { id: '4', nome: 'Rafael Souza', ativo: true },
];

const INITIAL_COMANDAS: Comanda[] = [
  {
    id: 'cmd-255',
    turnoId: 'turno-atual',
    numero: 255,
    montadorId: '1',
    montadorNome: 'Lucas Regis',
    status: 'na_cozinha',
    qtdPizzas: 1,
    especiais: { vulcao: 0, esfirras: 0, doce: 0, batataRecheada: 0, macarrao: 0, recheios: 0 },
    pizzasEquivalentes: 1,
    pontosRanking: 1,
    errosCount: 0,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'cmd-256',
    turnoId: 'turno-atual',
    numero: 256,
    montadorId: '1',
    montadorNome: 'Lucas Regis',
    status: 'na_cozinha',
    qtdPizzas: 1,
    especiais: { vulcao: 0, esfirras: 0, doce: 0, batataRecheada: 0, macarrao: 0, recheios: 0 },
    pizzasEquivalentes: 1,
    pontosRanking: 1,
    errosCount: 0,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'cmd-259',
    turnoId: 'turno-atual',
    numero: 259,
    montadorId: '1',
    montadorNome: 'Lucas Regis',
    status: 'na_cozinha',
    qtdPizzas: 1,
    especiais: { vulcao: 0, esfirras: 0, doce: 0, batataRecheada: 0, macarrao: 0, recheios: 0 },
    pizzasEquivalentes: 1,
    pontosRanking: 1,
    errosCount: 0,
    createdAt: new Date().toISOString(),
  },
];

function getCompetenciaAtual(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function readLocalState(): LocalState {
  if (typeof window === 'undefined') {
    return {
      turno: {
        id: 'turno-atual',
        competencia: getCompetenciaAtual(),
        status: 'aberto',
        abertoEm: new Date().toISOString(),
      },
      comandas: INITIAL_COMANDAS,
      erros: [],
      montadores: DEFAULT_MONTADORES,
    };
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as LocalState;
    }
  } catch {
    // ignore storage errors
  }

  const initial: LocalState = {
    turno: {
      id: 'turno-atual',
      competencia: getCompetenciaAtual(),
      status: 'aberto',
      abertoEm: new Date().toISOString(),
    },
    comandas: INITIAL_COMANDAS,
    erros: [],
    montadores: DEFAULT_MONTADORES,
  };
  writeLocalState(initial);
  return initial;
}

function writeLocalState(state: LocalState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

async function remoteFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const res = await fetch(`${PRODUCAO_API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.message || err?.error || `Erro na API de produção (${res.status})`);
  }
  const data = await res.json();
  return (data?.data ?? data) as T;
}

export const producaoApi = {
  async carregarOperacao(competencia: string): Promise<{
    turno: TurnoCozinha;
    comandas: Comanda[];
    montadores: Montador[];
    erros: ComandaErro[];
  }> {
    if (PRODUCAO_API_URL) {
      return remoteFetch(`/producao/operacao?competencia=${encodeURIComponent(competencia)}`);
    }
    const state = readLocalState();
    return {
      ...state,
      turno: { ...state.turno, competencia },
    };
  },

  async registrarComandas(payload: ComandaFormPayload): Promise<Comanda[]> {
    if (PRODUCAO_API_URL) {
      return remoteFetch('/producao/comandas', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }

    const state = readLocalState();
    const { pizzasEquivalentes, pontosRanking } = calcularEquivalencia(
      payload.qtdPizzas,
      payload.especiais,
    );
    const now = new Date().toISOString();
    const status: ComandaStatus = payload.jaEntrouForno ? 'no_forno' : 'na_cozinha';

    const novas: Comanda[] = payload.numeros.map((numero) => ({
      id: `cmd-${numero}-${Date.now()}`,
      turnoId: state.turno.id,
      numero,
      montadorId: payload.montadorId,
      montadorNome: payload.montadorNome,
      status,
      qtdPizzas: payload.qtdPizzas,
      especiais: { ...payload.especiais },
      pizzasEquivalentes,
      pontosRanking,
      observacao: payload.observacao?.trim() || undefined,
      errosCount: 0,
      createdAt: now,
      entrouFornoEm: payload.jaEntrouForno ? now : undefined,
    }));

    const existentes = new Set(state.comandas.map((c) => c.numero));
    for (const nova of novas) {
      if (existentes.has(nova.numero)) {
        throw new Error(`A comanda #${nova.numero} já está registrada neste turno.`);
      }
    }

    state.comandas = [...novas, ...state.comandas];
    writeLocalState(state);
    return novas;
  },

  async atualizarComanda(
    id: string,
    patch: Partial<Pick<Comanda, 'montadorId' | 'montadorNome' | 'qtdPizzas' | 'observacao' | 'especiais'>>,
  ): Promise<Comanda> {
    if (PRODUCAO_API_URL) {
      return remoteFetch(`/producao/comandas/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
    }

    const state = readLocalState();
    const idx = state.comandas.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Comanda não encontrada.');

    const atual = state.comandas[idx];
    const nextQtd = patch.qtdPizzas ?? atual.qtdPizzas;
    const nextEspeciais = patch.especiais ?? atual.especiais;
    const { pizzasEquivalentes, pontosRanking } = calcularEquivalencia(nextQtd, nextEspeciais);

    const updated: Comanda = {
      ...atual,
      ...patch,
      pizzasEquivalentes,
      pontosRanking,
    };

    state.comandas[idx] = updated;
    writeLocalState(state);
    return updated;
  },

  async avancarStatus(id: string): Promise<Comanda> {
    if (PRODUCAO_API_URL) {
      return remoteFetch(`/producao/comandas/${id}/status`, { method: 'PATCH' });
    }

    const state = readLocalState();
    const idx = state.comandas.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Comanda não encontrada.');

    const atual = state.comandas[idx];
    const now = new Date().toISOString();
    let nextStatus: ComandaStatus = atual.status;

    if (atual.status === 'na_cozinha') {
      nextStatus = 'no_forno';
    } else if (atual.status === 'no_forno') {
      nextStatus = 'finalizada';
    }

    const updated: Comanda = {
      ...atual,
      status: nextStatus,
      entrouFornoEm: nextStatus === 'no_forno' ? now : atual.entrouFornoEm,
      finalizadaEm: nextStatus === 'finalizada' ? now : atual.finalizadaEm,
    };

    state.comandas[idx] = updated;
    writeLocalState(state);
    return updated;
  },

  async registrarErro(comandaId: string, tipoErro: string, descricao?: string): Promise<ComandaErro> {
    if (PRODUCAO_API_URL) {
      return remoteFetch(`/producao/comandas/${comandaId}/erros`, {
        method: 'POST',
        body: JSON.stringify({ tipoErro, descricao }),
      });
    }

    const state = readLocalState();
    const idx = state.comandas.findIndex((c) => c.id === comandaId);
    if (idx === -1) throw new Error('Comanda não encontrada.');

    const comanda = state.comandas[idx];
    const novoErro: ComandaErro = {
      id: `err-${Date.now()}`,
      comandaId,
      numeroComanda: comanda.numero,
      montadorNome: comanda.montadorNome,
      tipoErro,
      descricao,
      createdAt: new Date().toISOString(),
    };

    state.comandas[idx] = { ...comanda, errosCount: comanda.errosCount + 1 };
    state.erros = [novoErro, ...state.erros];
    writeLocalState(state);
    return novoErro;
  },

  async encerrarCozinha(observacoes?: string): Promise<TurnoCozinha> {
    if (PRODUCAO_API_URL) {
      return remoteFetch('/producao/turno/encerrar', {
        method: 'POST',
        body: JSON.stringify({ observacoes }),
      });
    }

    const state = readLocalState();
    state.turno = {
      ...state.turno,
      status: 'encerrado',
      encerradoEm: new Date().toISOString(),
    };
    writeLocalState(state);
    return state.turno;
  },

  async reabrirCozinha(): Promise<TurnoCozinha> {
    if (PRODUCAO_API_URL) {
      return remoteFetch('/producao/turno/reabrir', { method: 'POST' });
    }
    const state = readLocalState();
    state.turno = {
      ...state.turno,
      status: 'aberto',
      encerradoEm: undefined,
    };
    writeLocalState(state);
    return state.turno;
  },
};
