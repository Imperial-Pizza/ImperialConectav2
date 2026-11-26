export type DepartamentosViewMode = 'table' | 'cards';

export type DepartamentoDetalheSubModule = 'colaboradores' | 'modulos';

export type ModuloStatus = 'ativo' | 'em_breve' | 'desativado';

export interface ModuloSistema {
  id: string;
  slug: string;
  nome: string;
  descricao: string;
  rota: string;
  icone: string;
  status: ModuloStatus;
  ordem: number;
  origem?: 'sync' | 'manual';
  departamentosCount?: number | null;
  lastSyncedAt?: string | null;
}

export interface ModuloManifestItem {
  slug: string;
  nome: string;
  descricao: string;
  rota: string;
  icone: string;
  status: ModuloStatus;
  ordem: number;
  departamentosCodigos?: string[];
}

export interface Departamento {
  id: string;
  nome: string;
  codigo: string;
  centroCusto: string;
  gestor: string;
  email: string;
  descricao: string;
  colaboradoresCount: number;
  modulos: ModuloSistema[];
  disponivel: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DepartamentoColaborador {
  id: string;
  nome: string;
  cargo: string;
  email: string;
  telefone: string;
  avatar: string;
  hasUser: boolean;
  role: string;
  active: boolean;
  createdAt: string;
}

export interface DepartamentoDetalhe extends Departamento {
  pessoas: DepartamentoColaborador[];
}

export interface DepartamentosListResponse {
  success: boolean;
  message: string;
  page: number;
  perPage: number;
  total: number;
  items: Departamento[];
}

export interface DepartamentoDetailResponse {
  success: boolean;
  message: string;
  item: DepartamentoDetalhe;
}

export interface DepartamentosStatsResponse {
  success: boolean;
  message: string;
  totalDepartamentos: number;
  totalColaboradores: number;
  totalModulos?: number;
  modulosAtivos?: number;
}

export interface ModulosListResponse {
  success: boolean;
  message: string;
  total: number;
  items: ModuloSistema[];
}

export interface ModulosSyncResponse {
  success: boolean;
  message: string;
  created: number;
  updated: number;
  deactivated: number;
  items: ModuloSistema[];
}

export interface DepartamentoUpdateModulosResponse {
  success: boolean;
  message: string;
  departamentoId: string;
  modulos: ModuloSistema[];
  disponivel: boolean;
}
