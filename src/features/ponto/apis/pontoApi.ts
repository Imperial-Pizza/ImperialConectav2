import { normalizeApiUrl } from '@/lib/api';
import { forceLogoutAndRedirect, getToken, isTokenExpired } from '@/lib/auth';
import type {
  AjustePonto,
  BatidaPonto,
  ColaboradorPonto,
  CredencialTotem,
  DepartamentoResumo,
  EspelhoMensalData,
  MeuHojeData,
  PainelEquipeData,
  RegistroBatidaResult,
  TipoBatida,
  TotemClockResponse,
  TotemIdentificacaoData,
  TotemRedeAdminData,
} from '../types';

const PONTO_API_URL = normalizeApiUrl(
  process.env.NEXT_PUBLIC_PONTO_API_URL || 'http://localhost:8030/api'
);

let cachedPublicIps: {
  ipv4: string | null;
  ipv6: string | null;
  fetchedAt: number;
} | null = null;

export function invalidatePublicIpCache(): void {
  cachedPublicIps = null;
}

async function fetchSingleIp(endpoint: string): Promise<string | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 2500);
  try {
    const res = await fetch(endpoint, {
      cache: 'no-store',
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ip?: string };
    return data?.ip?.trim() || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function detectPublicWifiIps(forceRefresh = false): Promise<{
  ipv4: string | null;
  ipv6: string | null;
}> {
  if (
    !forceRefresh &&
    cachedPublicIps &&
    Date.now() - cachedPublicIps.fetchedAt < 12000
  ) {
    return {
      ipv4: cachedPublicIps.ipv4,
      ipv6: cachedPublicIps.ipv6,
    };
  }

  const [ipv4Res, ipv64Res] = await Promise.all([
    fetchSingleIp('https://api4.ipify.org?format=json'),
    fetchSingleIp('https://api64.ipify.org?format=json'),
  ]);

  const ipv4 = ipv4Res;
  const ipv6 = ipv64Res && ipv64Res.includes(':') ? ipv64Res : null;

  cachedPublicIps = {
    ipv4,
    ipv6,
    fetchedAt: Date.now(),
  };

  return { ipv4, ipv6 };
}

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

function authHeaders(): HeadersInit {
  const token = getToken();
  if (!token || isTokenExpired(token)) {
    forceLogoutAndRedirect();
  }

  return {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function publicHeaders(): HeadersInit {
  return {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
}

async function unwrapAuth<T>(
  response: Response,
  fallbackError: string
): Promise<T> {
  if (response.status === 401) {
    forceLogoutAndRedirect();
    return new Promise<T>(() => {});
  }

  const json = (await response.json().catch(() => null)) as
    | ApiEnvelope<T>
    | { message?: string; error?: string }
    | null;

  if (!response.ok) {
    const msg =
      (json && 'message' in json && json.message) ||
      (json && 'error' in json && json.error) ||
      fallbackError;
    throw new Error(msg);
  }

  if (json && 'data' in json) {
    return json.data;
  }
  return json as T;
}

async function unwrapPublic<T>(
  response: Response,
  fallbackError: string
): Promise<T> {
  const json = (await response.json().catch(() => null)) as
    | ApiEnvelope<T>
    | { message?: string; error?: string }
    | null;

  if (!response.ok) {
    const msg =
      (json && 'message' in json && json.message) ||
      (json && 'error' in json && json.error) ||
      fallbackError;
    throw new Error(msg);
  }

  if (json && 'data' in json) {
    return json.data;
  }
  return json as T;
}

export const pontoApi = {
  // ===========================================================================
  // AUTOATENDIMENTO DO COLABORADOR LOGADO
  // ===========================================================================
  obterMeuHoje: async (): Promise<MeuHojeData> => {
    const res = await fetch(`${PONTO_API_URL}/ponto/meu-hoje`, {
      headers: authHeaders(),
    });
    return unwrapAuth<MeuHojeData>(res, 'Erro ao carregar resumo do ponto.');
  },

  baterMeuPonto: async (payload?: {
    tipo?: TipoBatida;
    observacao?: string;
  }): Promise<RegistroBatidaResult> => {
    const ips = await detectPublicWifiIps(true);
    const res = await fetch(`${PONTO_API_URL}/ponto/batidas`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        ...(payload ?? {}),
        client_ipv4: ips.ipv4,
        client_ipv6: ips.ipv6,
      }),
    });
    return unwrapAuth<RegistroBatidaResult>(
      res,
      'Não foi possível registrar a batida de ponto.'
    );
  },

  obterMeuEspelho: async (mes: string): Promise<EspelhoMensalData> => {
    const url = new URL(`${PONTO_API_URL}/ponto/meu-espelho`);
    if (mes) url.searchParams.set('mes', mes);
    const res = await fetch(url.toString(), { headers: authHeaders() });
    return unwrapAuth<EspelhoMensalData>(
      res,
      'Erro ao carregar seu espelho de ponto.'
    );
  },

  solicitarMeuAjuste: async (payload: {
    acao: 'incluir' | 'editar' | 'excluir';
    batida_id?: number | null;
    data: string;
    hora: string;
    tipo: TipoBatida;
    motivo: string;
  }): Promise<AjustePonto> => {
    const res = await fetch(`${PONTO_API_URL}/ponto/meus-ajustes`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    return unwrapAuth<AjustePonto>(
      res,
      'Erro ao enviar solicitação de ajuste.'
    );
  },

  // ===========================================================================
  // GESTÃO DO DEPARTAMENTO ADMINISTRATIVO (ADM-01)
  // ===========================================================================
  listarFuncionarios: async (params?: {
    search?: string;
    departamento?: string;
    status?: string;
  }): Promise<{
    funcionarios: ColaboradorPonto[];
    departamentos: DepartamentoResumo[];
  }> => {
    const url = new URL(`${PONTO_API_URL}/ponto/funcionarios`);
    if (params?.search) url.searchParams.set('search', params.search);
    if (params?.departamento)
      url.searchParams.set('departamento', params.departamento);
    if (params?.status) url.searchParams.set('status', params.status);

    const res = await fetch(url.toString(), { headers: authHeaders() });
    return unwrapAuth(res, 'Erro ao carregar funcionários cadastrados no Auth.');
  },

  obterPainelEquipe: async (params?: {
    data?: string;
    data_inicio?: string;
    data_fim?: string;
    departamento?: string;
    search?: string;
  }): Promise<PainelEquipeData> => {
    const url = new URL(`${PONTO_API_URL}/ponto/equipe`);
    if (params?.data) url.searchParams.set('data', params.data);
    if (params?.data_inicio)
      url.searchParams.set('data_inicio', params.data_inicio);
    if (params?.data_fim) url.searchParams.set('data_fim', params.data_fim);
    if (params?.departamento)
      url.searchParams.set('departamento', params.departamento);
    if (params?.search) url.searchParams.set('search', params.search);

    const res = await fetch(url.toString(), { headers: authHeaders() });
    return unwrapAuth<PainelEquipeData>(
      res,
      'Erro ao carregar painel de presença da equipe.'
    );
  },

  obterEspelhoColaborador: async (
    colaboradorId: string,
    mes: string
  ): Promise<EspelhoMensalData> => {
    const url = new URL(`${PONTO_API_URL}/ponto/espelho`);
    url.searchParams.set('colaborador_id', colaboradorId);
    if (mes) url.searchParams.set('mes', mes);

    const res = await fetch(url.toString(), { headers: authHeaders() });
    return unwrapAuth<EspelhoMensalData>(
      res,
      'Erro ao carregar espelho do funcionário.'
    );
  },

  lancarBatidaAdmin: async (payload: {
    colaborador_id: string;
    data: string;
    hora: string;
    tipo: TipoBatida;
    observacao?: string;
  }): Promise<BatidaPonto> => {
    const res = await fetch(`${PONTO_API_URL}/ponto/admin/batidas`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    return unwrapAuth<BatidaPonto>(
      res,
      'Erro ao lançar batida manualmente.'
    );
  },

  editarBatidaAdmin: async (
    batidaId: number,
    payload: {
      data?: string;
      hora: string;
      tipo: TipoBatida;
      observacao?: string;
    }
  ): Promise<BatidaPonto> => {
    const res = await fetch(
      `${PONTO_API_URL}/ponto/admin/batidas/${batidaId}`,
      {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(payload),
      }
    );
    return unwrapAuth<BatidaPonto>(res, 'Erro ao editar batida.');
  },

  excluirBatidaAdmin: async (batidaId: number): Promise<void> => {
    const res = await fetch(
      `${PONTO_API_URL}/ponto/admin/batidas/${batidaId}`,
      {
        method: 'DELETE',
        headers: authHeaders(),
      }
    );
    await unwrapAuth(res, 'Erro ao excluir batida.');
  },

  listarAjustesAdmin: async (status?: string): Promise<AjustePonto[]> => {
    const url = new URL(`${PONTO_API_URL}/ponto/ajustes`);
    if (status) url.searchParams.set('status', status);

    const res = await fetch(url.toString(), { headers: authHeaders() });
    return unwrapAuth<AjustePonto[]>(
      res,
      'Erro ao carregar solicitações de ajuste.'
    );
  },

  avaliarAjusteAdmin: async (
    ajusteId: string | number,
    status: 'aprovado' | 'recusado',
    resposta?: string
  ): Promise<AjustePonto> => {
    const res = await fetch(`${PONTO_API_URL}/ponto/ajustes/${ajusteId}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ status, resposta }),
    });
    return unwrapAuth<AjustePonto>(
      res,
      'Erro ao avaliar solicitação de ajuste.'
    );
  },

  atualizarCpfColaborador: async (
    colaboradorId: string,
    cpf: string
  ): Promise<ColaboradorPonto> => {
    const res = await fetch(
      `${PONTO_API_URL}/ponto/credenciais/${encodeURIComponent(colaboradorId)}/cpf`,
      {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ cpf }),
      }
    );
    return unwrapAuth<ColaboradorPonto>(res, 'Erro ao atualizar CPF do colaborador.');
  },

  atualizarPinColaborador: async (
    colaboradorId: string,
    pin?: string
  ): Promise<CredencialTotem> => {
    const res = await fetch(
      `${PONTO_API_URL}/ponto/credenciais/${encodeURIComponent(colaboradorId)}/pin`,
      {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(pin ? { pin } : {}),
      }
    );
    return unwrapAuth<CredencialTotem>(res, 'Erro ao atualizar PIN.');
  },

  regenerarQrColaborador: async (
    colaboradorId: string
  ): Promise<CredencialTotem> => {
    const res = await fetch(
      `${PONTO_API_URL}/ponto/credenciais/${encodeURIComponent(colaboradorId)}/regenerar-qr`,
      {
        method: 'POST',
        headers: authHeaders(),
      }
    );
    return unwrapAuth<CredencialTotem>(res, 'Erro ao regenerar QR Code.');
  },

  obterRedeTotem: async (forceRefreshIp = false): Promise<TotemRedeAdminData> => {
    const ips = await detectPublicWifiIps(forceRefreshIp);
    const url = new URL(`${PONTO_API_URL}/ponto/rede-totem`);
    if (ips.ipv4) url.searchParams.set('ipv4', ips.ipv4);
    if (ips.ipv6) url.searchParams.set('ipv6', ips.ipv6);

    const res = await fetch(url.toString(), {
      headers: authHeaders(),
    });
    return unwrapAuth<TotemRedeAdminData>(
      res,
      'Erro ao carregar configuração de Wi-Fi do Totem.'
    );
  },

  vincularWifiAtualTotem: async (
    nomeRede?: string
  ): Promise<TotemRedeAdminData> => {
    const ips = await detectPublicWifiIps(true);
    const res = await fetch(`${PONTO_API_URL}/ponto/rede-totem`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({
        acao: 'vincular_atual',
        nome_rede: nomeRede || 'Wi-Fi Imperial Pizza',
        client_ipv4: ips.ipv4,
        client_ipv6: ips.ipv6,
      }),
    });
    return unwrapAuth<TotemRedeAdminData>(
      res,
      'Erro ao vincular o Wi-Fi atual ao Totem.'
    );
  },

  atualizarConfigRedeTotem: async (payload: {
    ativo?: boolean;
    nome_rede?: string;
    allowed_ipv4?: string | null;
    allowed_ipv6_prefix?: string | null;
    allowed_extra_ips?: string;
  }): Promise<TotemRedeAdminData> => {
    const ips = await detectPublicWifiIps(false);
    const res = await fetch(`${PONTO_API_URL}/ponto/rede-totem`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({
        acao: 'atualizar_config',
        ...payload,
        client_ipv4: ips.ipv4,
        client_ipv6: ips.ipv6,
      }),
    });
    return unwrapAuth<TotemRedeAdminData>(
      res,
      'Erro ao atualizar configuração de Wi-Fi do Totem.'
    );
  },

  // ===========================================================================
  // ROTAS PÚBLICAS DO TOTEM / TABLET DA LOJA (SEM LOGIN)
  // ===========================================================================
  totemClock: async (forceRefreshIp = false): Promise<TotemClockResponse> => {
    const ips = await detectPublicWifiIps(forceRefreshIp);
    const url = new URL(`${PONTO_API_URL}/totem/clock`);
    if (ips.ipv4) url.searchParams.set('ipv4', ips.ipv4);
    if (ips.ipv6) url.searchParams.set('ipv6', ips.ipv6);

    const res = await fetch(url.toString(), {
      headers: publicHeaders(),
      cache: 'no-store',
    });
    return unwrapPublic<TotemClockResponse>(
      res,
      'Erro ao sincronizar relógio e rede do totem.'
    );
  },

  totemIdentificar: async (payload: {
    cpf?: string;
    pin?: string;
    qr_token?: string;
  }): Promise<TotemIdentificacaoData> => {
    const ips = await detectPublicWifiIps(false);
    const res = await fetch(`${PONTO_API_URL}/totem/identificar`, {
      method: 'POST',
      headers: publicHeaders(),
      body: JSON.stringify({
        ...payload,
        client_ipv4: ips.ipv4,
        client_ipv6: ips.ipv6,
      }),
    });
    return unwrapPublic<TotemIdentificacaoData>(
      res,
      'CPF ou QR Code não reconhecido.'
    );
  },

  totemBater: async (payload: {
    cpf?: string;
    pin?: string;
    qr_token?: string;
    tipo?: TipoBatida;
    observacao?: string;
  }): Promise<RegistroBatidaResult> => {
    const ips = await detectPublicWifiIps(false);
    const res = await fetch(`${PONTO_API_URL}/totem/bater`, {
      method: 'POST',
      headers: publicHeaders(),
      body: JSON.stringify({
        ...payload,
        client_ipv4: ips.ipv4,
        client_ipv6: ips.ipv6,
      }),
    });
    return unwrapPublic<RegistroBatidaResult>(
      res,
      'Não foi possível registrar o ponto no Totem.'
    );
  },
};
