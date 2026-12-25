import { departamentosApi } from '../apis/departamentosApi';
import { SYSTEM_MODULES_MANIFEST } from '../modules.manifest';
import type {
  Departamento,
  DepartamentoDetalhe,
  DepartamentosListResponse,
  DepartamentosStatsResponse,
  DepartamentoUpdateModulosResponse,
  ModuloSistema,
  ModulosSyncResponse,
  NovoColaboradorPayload,
  PermissoesPorPaginaMap,
} from '../types';

export async function fetchDepartamentos(params?: {
  search?: string;
  page?: number;
  perPage?: number;
}): Promise<DepartamentosListResponse> {
  return departamentosApi.listarDepartamentos(params);
}

export async function fetchDepartamentoDetalhe(id: string): Promise<DepartamentoDetalhe> {
  const res = await departamentosApi.obterDetalhe(id);
  return res.item;
}

export async function fetchDepartamentosStats(): Promise<DepartamentosStatsResponse> {
  return departamentosApi.obterStats();
}

export async function fetchCatalogoModulos(status?: string): Promise<ModuloSistema[]> {
  const res = await departamentosApi.listarModulos(status);
  return res.items || [];
}

export async function syncModulosDoSistema(): Promise<ModulosSyncResponse> {
  return departamentosApi.sincronizarModulos(SYSTEM_MODULES_MANIFEST, true);
}

export async function updateDepartamentoModulos(
  departamentoId: string,
  modulosSlugs: string[]
): Promise<DepartamentoUpdateModulosResponse> {
  return departamentosApi.salvarModulosDepartamento(departamentoId, modulosSlugs);
}

export async function criarColaboradorNoDepartamento(
  payload: NovoColaboradorPayload
) {
  return departamentosApi.adicionarColaborador(payload);
}

export async function fetchPermissoesColaborador(colaboradorId: string) {
  return departamentosApi.obterPermissoesColaborador(colaboradorId);
}

export async function updatePermissoesColaborador(
  colaboradorId: string,
  permissoes: PermissoesPorPaginaMap,
  role?: string
) {
  return departamentosApi.salvarPermissoesColaborador(
    colaboradorId,
    permissoes,
    role
  );
}

export async function fetchMinhasPermissoes() {
  return departamentosApi.obterMinhasPermissoes();
}

export async function updateRemuneracaoColaborador(
  colaboradorId: string,
  modalidade: 'fixo' | 'diarista',
  valor: number
) {
  return departamentosApi.atualizarRemuneracaoColaborador(colaboradorId, {
    modalidade_remuneracao: modalidade,
    valor_remuneracao: valor,
  });
}

export async function updateCpfColaborador(
  colaboradorId: string,
  cpf: string
) {
  return departamentosApi.atualizarCpfColaborador(colaboradorId, cpf);
}

export function exportarDepartamentosCsv(items: Departamento[]): void {
  if (typeof window === 'undefined' || items.length === 0) return;

  const headers = [
    'Código',
    'Nome do Departamento',
    'Centro de Custo',
    'Gestor Responsável',
    'E-mail',
    'Colaboradores',
    'Módulos Vinculados',
    'Disponível',
    'Descrição',
  ];

  const escapeCsv = (val: unknown) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = items.map((d) =>
    [
      d.codigo,
      d.nome,
      d.centroCusto,
      d.gestor,
      d.email,
      d.colaboradoresCount,
      (d.modulos || []).map((m) => m.nome).join(', '),
      d.disponivel !== false ? 'Sim' : 'Em Breve',
      d.descricao,
    ]
      .map(escapeCsv)
      .join(';')
  );

  const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `departamentos-imperial-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
