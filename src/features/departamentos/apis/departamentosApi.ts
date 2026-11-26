// src/features/departamentos/apis/departamentosApi.ts

import { forceLogoutAndRedirect, getToken, isTokenExpired } from '@/lib/auth';
import type {
  DepartamentoDetailResponse,
  DepartamentosListResponse,
  DepartamentosStatsResponse,
  DepartamentoUpdateModulosResponse,
  ModuloManifestItem,
  ModulosListResponse,
  ModulosSyncResponse,
} from '../types';

const AUTH_API_URL = process.env.NEXT_PUBLIC_AUTH_API_URL || 'http://localhost:8020/api';

function getHeaders(): HeadersInit {
  const token = getToken();
  if (!token || isTokenExpired(token)) {
    forceLogoutAndRedirect();
  }

  return {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-Application-Key': 'imperial-conecta',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function handleResponse<T>(response: Response, fallbackMessage: string): Promise<T> {
  if (response.status === 401) {
    forceLogoutAndRedirect();
    return new Promise<T>(() => {});
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.message || errorData?.error || fallbackMessage);
  }
  return response.json();
}

export const departamentosApi = {
  /** GET /api/departamentos — lista departamentos paginados e com busca */
  listarDepartamentos: async (params?: {
    search?: string;
    page?: number;
    perPage?: number;
  }): Promise<DepartamentosListResponse> => {
    const url = new URL(`${AUTH_API_URL}/departamentos`);
    if (params?.search && params.search.trim() !== '') {
      url.searchParams.set('search', params.search.trim());
    }
    if (params?.page) {
      url.searchParams.set('page', String(params.page));
    }
    if (params?.perPage) {
      url.searchParams.set('perPage', String(params.perPage));
    }

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: getHeaders(),
    });

    return handleResponse<DepartamentosListResponse>(
      response,
      'Erro ao carregar os departamentos cadastrados.'
    );
  },

  /** GET /api/departamentos/stats — obtém totais de departamentos, colaboradores e módulos */
  obterStats: async (): Promise<DepartamentosStatsResponse> => {
    const response = await fetch(`${AUTH_API_URL}/departamentos/stats`, {
      method: 'GET',
      headers: getHeaders(),
    });

    return handleResponse<DepartamentosStatsResponse>(
      response,
      'Erro ao obter estatísticas de departamentos.'
    );
  },

  /** GET /api/departamentos/{id} — obtém detalhes do departamento + lista de colaboradores + módulos */
  obterDetalhe: async (id: string): Promise<DepartamentoDetailResponse> => {
    const response = await fetch(`${AUTH_API_URL}/departamentos/${encodeURIComponent(id)}`, {
      method: 'GET',
      headers: getHeaders(),
    });

    return handleResponse<DepartamentoDetailResponse>(
      response,
      'Erro ao carregar detalhes do departamento.'
    );
  },

  /** GET /api/modulos — lista o catálogo de módulos persistidos no banco */
  listarModulos: async (status?: string): Promise<ModulosListResponse> => {
    const url = new URL(`${AUTH_API_URL}/modulos`);
    if (status && status.trim() !== '') {
      url.searchParams.set('status', status.trim());
    }

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: getHeaders(),
    });

    return handleResponse<ModulosListResponse>(
      response,
      'Erro ao carregar o catálogo de módulos do sistema.'
    );
  },

  /** POST /api/modulos/sync — sincroniza o manifesto de módulos do frontend com o banco de dados */
  sincronizarModulos: async (
    modulos: ModuloManifestItem[],
    deactivateMissing = true
  ): Promise<ModulosSyncResponse> => {
    const response = await fetch(`${AUTH_API_URL}/modulos/sync`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({
        modulos,
        deactivateMissing,
      }),
    });

    return handleResponse<ModulosSyncResponse>(
      response,
      'Erro ao sincronizar os módulos do sistema com o banco de dados.'
    );
  },

  /** PUT /api/departamentos/{id}/modulos — salva os módulos vinculados ao departamento */
  salvarModulosDepartamento: async (
    departamentoId: string,
    modulosSlugs: string[]
  ): Promise<DepartamentoUpdateModulosResponse> => {
    const response = await fetch(
      `${AUTH_API_URL}/departamentos/${encodeURIComponent(departamentoId)}/modulos`,
      {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({
          modulos: modulosSlugs,
        }),
      }
    );

    return handleResponse<DepartamentoUpdateModulosResponse>(
      response,
      'Erro ao atualizar os módulos vinculados ao departamento.'
    );
  },
};
