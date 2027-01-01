import { normalizeApiUrl } from '@/lib/api';
import { forceLogoutAndRedirect, getToken, isTokenExpired } from '@/lib/auth';
import type {
  Comanda,
  ComandaErro,
  ComandaFormPayload,
  LiberacaoCozinha,
  Montador,
  RelatorioErrosResponse,
  RelatorioRankingResponse,
  RelatorioResumoResponse,
  RelatorioTurnosResponse,
  TurnoCozinha,
} from '../types';

const PRODUCAO_API_URL = normalizeApiUrl(
  process.env.NEXT_PUBLIC_PRODUCAO_API_URL || 'http://localhost:8040/api'
);

export class ProducaoApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ProducaoApiError';
    this.status = status;
  }
}

function buildFriendlyErrorMessage(status: number, rawMessage?: string): string {
  const clean = rawMessage?.trim();
  if (status === 409) {
    if (clean && !clean.toLowerCase().includes('sqlstate')) {
      return clean;
    }
    return 'Ops! Já existe uma comanda com esse número neste turno. Verifique os números informados.';
  }
  if (status === 423) {
    return (
      clean ||
      'Cozinha aguardando abertura: um Montador precisa bater o ponto de entrada primeiro.'
    );
  }
  if (clean) {
    return clean;
  }
  return `Não foi possível concluir a operação na cozinha (código ${status}).`;
}

async function remoteFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  if (token && isTokenExpired(token)) {
    forceLogoutAndRedirect();
    throw new ProducaoApiError('Sessão expirada. Faça login novamente.', 401);
  }

  const res = await fetch(`${PRODUCAO_API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (res.status === 401) {
    forceLogoutAndRedirect();
    throw new ProducaoApiError('Sessão inválida ou expirada.', 401);
  }

  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ProducaoApiError(
      buildFriendlyErrorMessage(res.status, body?.message || body?.error),
      res.status,
    );
  }

  return (body?.data ?? body) as T;
}

export interface OperacaoCozinhaResponse {
  turno: TurnoCozinha;
  comandas: Comanda[];
  montadores: Montador[];
  erros: ComandaErro[];
  liberacao: LiberacaoCozinha;
}

export const producaoApi = {
  async carregarOperacao(competencia: string): Promise<OperacaoCozinhaResponse> {
    return remoteFetch<OperacaoCozinhaResponse>(
      `/producao/operacao?competencia=${encodeURIComponent(competencia)}`,
    );
  },

  async listarMontadores(apenasPresentes = false): Promise<Montador[]> {
    const query = apenasPresentes ? '?presentes=1' : '';
    return remoteFetch<Montador[]>(`/producao/montadores${query}`);
  },

  async registrarComandas(payload: ComandaFormPayload): Promise<Comanda[]> {
    return remoteFetch<Comanda[]>('/producao/comandas', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async atualizarComanda(
    id: string,
    patch: Partial<
      Pick<Comanda, 'montadorId' | 'montadorNome' | 'qtdPizzas' | 'observacao' | 'especiais'>
    >,
  ): Promise<Comanda> {
    return remoteFetch<Comanda>(`/producao/comandas/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },

  async avancarStatus(id: string): Promise<Comanda> {
    return remoteFetch<Comanda>(`/producao/comandas/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
    });
  },

  async registrarErro(
    comandaId: string,
    tipoErro: string,
    descricao?: string,
  ): Promise<ComandaErro> {
    return remoteFetch<ComandaErro>(
      `/producao/comandas/${encodeURIComponent(comandaId)}/erros`,
      {
        method: 'POST',
        body: JSON.stringify({ tipoErro, descricao }),
      },
    );
  },

  async encerrarCozinha(observacoes?: string): Promise<TurnoCozinha> {
    return remoteFetch<TurnoCozinha>('/producao/turno/encerrar', {
      method: 'POST',
      body: JSON.stringify({ observacoes }),
    });
  },

  async reabrirCozinha(): Promise<TurnoCozinha> {
    return remoteFetch<TurnoCozinha>('/producao/turno/reabrir', {
      method: 'POST',
    });
  },

  async relatorioResumo(dataInicio: string, dataFim: string): Promise<RelatorioResumoResponse> {
    return remoteFetch<RelatorioResumoResponse>(
      `/producao/relatorios/resumo?dataInicio=${encodeURIComponent(dataInicio)}&dataFim=${encodeURIComponent(dataFim)}`,
    );
  },

  async relatorioRanking(dataInicio: string, dataFim: string): Promise<RelatorioRankingResponse> {
    return remoteFetch<RelatorioRankingResponse>(
      `/producao/relatorios/ranking?dataInicio=${encodeURIComponent(dataInicio)}&dataFim=${encodeURIComponent(dataFim)}`,
    );
  },

  async relatorioErros(dataInicio: string, dataFim: string): Promise<RelatorioErrosResponse> {
    return remoteFetch<RelatorioErrosResponse>(
      `/producao/relatorios/erros?dataInicio=${encodeURIComponent(dataInicio)}&dataFim=${encodeURIComponent(dataFim)}`,
    );
  },

  async relatorioTurnos(dataInicio: string, dataFim: string): Promise<RelatorioTurnosResponse> {
    return remoteFetch<RelatorioTurnosResponse>(
      `/producao/relatorios/turnos?dataInicio=${encodeURIComponent(dataInicio)}&dataFim=${encodeURIComponent(dataFim)}`,
    );
  },
};
