export type DepartamentosViewMode = 'table' | 'cards';

export type DepartamentoDetalheSubModule = 'colaboradores' | 'modulos';

export type ModuloStatus = 'ativo' | 'em_breve' | 'desativado';

export type ModalidadeRemuneracao = 'fixo' | 'diarista';

export interface RemuneracaoColaboradorInfo {
  modalidade: ModalidadeRemuneracao;
  tipo_remuneracao: 'mensal' | 'diaria' | string;
  valor: number;
}

export interface RemuneracaoColaboradorPayload {
  modalidade: ModalidadeRemuneracao;
  tipo_remuneracao: 'mensal' | 'diaria';
  salario_base: number;
}

export type PaginaAcaoCode = 'view' | 'create' | 'edit' | 'delete';

export interface ModuloPaginaExtraItem {
  code: string;
  label: string;
  descricao?: string;
}

export interface ModuloPaginaEndpointItem {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  acao: PaginaAcaoCode | string;
  servico: 'auth' | 'estoque' | 'ponto' | 'producao';
}

export interface PaginaPermissaoConfig {
  view: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
  extras: string[];
}

export type PermissoesPorPaginaMap = Record<string, PaginaPermissaoConfig>;

export interface ModuloPaginaItem {
  slug: string;
  moduloSlug: string;
  nome: string;
  descricao: string;
  icone?: string;
  obrigatoria?: boolean;
  acoesSuportadas?: PaginaAcaoCode[];
  extrasSuportados?: ModuloPaginaExtraItem[];
  endpoints?: ModuloPaginaEndpointItem[];
}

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
  paginas?: string[];
  subpaginas?: ModuloPaginaItem[];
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
  subpaginas?: ModuloPaginaItem[];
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
  cpf?: string | null;
  avatar: string;
  hasUser: boolean;
  role: string;
  active: boolean;
  tipoContratacao?: string;
  remuneracao?: RemuneracaoColaboradorInfo | null;
  modulos?: ModuloSistema[];
  permissoes?: PermissoesPorPaginaMap;
  dadosBancarios?: DadosBancariosColaboradorPayload | null;
  createdAt: string;
}

export interface DadosBancariosColaboradorPayload {
  banco_nome?: string;
  banco_codigo?: string;
  agencia?: string;
  conta?: string;
  digito_conta?: string;
  tipo_conta?: 'corrente' | 'poupanca' | 'salario' | 'pagamento';
  tipo_chave_pix?: 'cpf' | 'email' | 'telefone' | 'aleatoria' | '';
  chave_pix?: string;
  titular_nome?: string;
  titular_cpf?: string;
}

export interface NovoColaboradorPayload {
  nome: string;
  email?: string;
  password?: string;
  cargo?: string;
  telefone?: string;
  cpf: string;
  role?: string;
  departamento_id: string;
  tipo_contratacao?: 'clt' | 'diarista' | 'pj' | 'estagio' | 'temporario' | 'autonomo';
  modalidade_remuneracao?: ModalidadeRemuneracao;
  remuneracao?: RemuneracaoColaboradorPayload;
  modulos?: string[];
  paginas?: string[];
  permissoes?: PermissoesPorPaginaMap;
  dados_bancarios?: DadosBancariosColaboradorPayload;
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
