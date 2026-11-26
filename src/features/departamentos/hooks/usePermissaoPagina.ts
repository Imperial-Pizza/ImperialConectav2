'use client';

import { useState, useEffect, useCallback } from 'react';
import { getToken } from '@/lib/auth';
import { fetchMinhasPermissoes } from '../services/departamentosService';
import {
  buildDefaultPermissoesForRole,
  getAllSubpaginas,
  getSubpaginasByModuloSlug,
} from '../modules.manifest';
import type {
  PaginaAcaoCode,
  PermissoesPorPaginaMap,
} from '../types';

let cachedToken: string | null = null;
let cachedMatrix: PermissoesPorPaginaMap | null = null;
let cachedRole: string | null = null;

/**
 * Decodifica sincronamente o claim `perms` do JWT atual (se existir) para
 * evitar qualquer flash de telas não autorizadas no primeiro carregamento.
 */
function decodeMatrixFromJwt(token: string | null): {
  matrix: PermissoesPorPaginaMap | null;
  role: string | null;
} {
  if (!token) return { matrix: null, role: null };

  try {
    const parts = token.split('.');
    if (parts.length !== 3) return { matrix: null, role: null };

    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      '='
    );
    const payload = JSON.parse(atob(padded));
    const jwtRole =
      typeof payload?.role === 'string' ? payload.role.toLowerCase() : null;
    const compact = payload?.perms;

    if (!compact || typeof compact !== 'object') {
      return { matrix: null, role: jwtRole };
    }

    const allPages = getAllSubpaginas();
    const matrix: PermissoesPorPaginaMap = {};

    for (const pag of allPages) {
      const entry = compact[pag.slug];
      if (entry && typeof entry === 'object') {
        const view = Boolean(entry.v);
        matrix[pag.slug] = {
          view,
          create: view && Boolean(entry.c),
          edit: view && Boolean(entry.e),
          delete: view && Boolean(entry.d),
          extras:
            view && Array.isArray(entry.x) ? entry.x.map(String) : [],
        };
      } else {
        matrix[pag.slug] = {
          view: false,
          create: false,
          edit: false,
          delete: false,
          extras: [],
        };
      }
    }

    return { matrix, role: jwtRole };
  } catch {
    return { matrix: null, role: null };
  }
}

/**
 * Limpa o cache em memória de permissões (útil ao trocar de sessão).
 */
export function clearPermissoesCache(): void {
  cachedToken = null;
  cachedMatrix = null;
  cachedRole = null;
}

/**
 * Hook para verificar se o usuário logado possui permissão para uma determinada
 * página (`paginaSlug`), módulo (`moduloSlug`) e ação (`view` | `create` | `edit` | `delete` | extra).
 */
export function usePermissaoPagina(paginaSlug?: string) {
  const currentToken = typeof window !== 'undefined' ? getToken() : null;

  // Se o token mudou (novo login / outro usuário), invalida o cache imediatamente
  if (currentToken !== cachedToken) {
    const decoded = decodeMatrixFromJwt(currentToken);
    cachedToken = currentToken;
    cachedMatrix = decoded.matrix;
    cachedRole = decoded.role;
  }

  const [permissoes, setPermissoes] = useState<PermissoesPorPaginaMap>(() => {
    if (cachedMatrix) return cachedMatrix;
    const decoded = decodeMatrixFromJwt(currentToken);
    if (decoded.matrix) return decoded.matrix;
    return buildDefaultPermissoesForRole(
      decoded.role || 'operador',
      getAllSubpaginas()
    );
  });

  const [role, setRole] = useState<string>(() => {
    if (cachedRole) return cachedRole;
    const decoded = decodeMatrixFromJwt(currentToken);
    return decoded.role || 'operador';
  });

  const [isLoading, setIsLoading] = useState<boolean>(!cachedMatrix);

  const reloadPermissoes = useCallback(async () => {
    const tokenNow = getToken();
    if (!tokenNow) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const res = await fetchMinhasPermissoes();
      if (res?.permissoes) {
        cachedToken = tokenNow;
        cachedMatrix = res.permissoes;
        cachedRole = (res.role || 'operador').toLowerCase();
        setPermissoes(res.permissoes);
        setRole(cachedRole);
      }
    } catch {
      // Mantém estado decodificado do JWT em caso de falha de rede
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    reloadPermissoes();
  }, [currentToken, reloadPermissoes]);

  /**
   * Verifica se o usuário tem permissão para `acao` na página `targetPaginaSlug` (ou `paginaSlug` padrão do hook).
   * Respeita estritamente a matriz `permissoes` configurada para o colaborador.
   */
  const can = useCallback(
    (
      acao: PaginaAcaoCode | string = 'view',
      targetPaginaSlug?: string
    ): boolean => {
      const slug = targetPaginaSlug ?? paginaSlug;
      if (!slug) return true;

      const cfg = permissoes[slug];
      if (!cfg) {
        return role === 'admin';
      }
      if (!cfg.view) return false;

      if (
        acao === 'view' ||
        acao === 'create' ||
        acao === 'edit' ||
        acao === 'delete'
      ) {
        return Boolean(cfg[acao]);
      }

      return Array.isArray(cfg.extras) && cfg.extras.includes(acao);
    },
    [permissoes, role, paginaSlug]
  );

  /**
   * Verifica se o usuário pode visualizar pelo menos 1 página interna de um módulo (`dashboard`, `estoque`, `departamentos`).
   */
  const canViewModulo = useCallback(
    (moduloSlug: string): boolean => {
      const subpaginas = getSubpaginasByModuloSlug(moduloSlug);
      if (subpaginas.length === 0) return true;
      return subpaginas.some((p) => Boolean(permissoes[p.slug]?.view));
    },
    [permissoes]
  );

  return {
    permissoes,
    role,
    isLoading,
    can,
    canViewModulo,
    reloadPermissoes,
  };
}
