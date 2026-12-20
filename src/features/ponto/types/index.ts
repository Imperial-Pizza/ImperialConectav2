export type TipoBatida =
  | 'entrada'
  | 'saida_intervalo'
  | 'volta_intervalo'
  | 'saida';

export type OrigemBatida =
  | 'web'
  | 'totem_pin'
  | 'totem_qr'
  | 'manual'
  | 'ajuste';

export type StatusDiaPonto =
  | 'sem_registro'
  | 'trabalhando'
  | 'em_intervalo'
  | 'encerrado';

export type PontoSubModule =
  | 'registrar'
  | 'meu-espelho'
  | 'espelho-equipe'
  | 'ajustes'
  | 'credenciais';

export interface CredencialTotem {
  pin: string;
  qr_token: string;
  ativo: boolean;
  ultimo_uso_em: string | null;
}

export interface ColaboradorPonto {
  id: string;
  numeric_id: number;
  user_id: number | null;
  matricula: string | null;
  nome: string;
  cpf?: string | null;
  cargo: string;
  email: string | null;
  telefone: string;
  avatar: string;
  foto_url: string | null;
  jornada_trabalho: string;
  carga_horaria_semanal: number;
  regime_trabalho: string;
  tipo_contratacao: string;
  status: string;
  departamento_id: string | null;
  departamento_nome: string;
  departamento_codigo: string;
  chave_pix?: string | null;
  tipo_chave_pix?: string | null;
  modalidade_remuneracao?: 'fixo' | 'diarista';
  tipo_remuneracao?: string;
  valor_remuneracao?: number;
  credencial?: CredencialTotem | null;
}

export interface BatidaPonto {
  id: number;
  public_id: string;
  colaborador_public_id: string;
  colaborador_nome: string;
  departamento_codigo: string | null;
  data_referencia: string;
  data_hora: string;
  hora: string;
  hora_completa: string;
  tipo: TipoBatida;
  origem: OrigemBatida;
  observacao: string | null;
  registrado_por: string | null;
}

export interface ResumoDiaPonto {
  status_dia: StatusDiaPonto;
  proxima_batida: TipoBatida;
  segundos_trabalhados: number;
  horas_trabalhadas_fmt: string;
  segundos_intervalo: number;
  intervalo_fmt: string;
  turno_aberto_desde: string | null;
  batidas: BatidaPonto[];
}

export interface MeuHojeData {
  vinculado: boolean;
  is_administrativo: boolean;
  servidor_agora: string;
  data_hoje: string;
  colaborador: ColaboradorPonto | null;
  resumo_dia: ResumoDiaPonto;
  ajustes_pendentes: number;
}

export interface DepartamentoResumo {
  id: string;
  nome: string;
  codigo: string;
}

export interface EquipeKpis {
  total_colaboradores: number;
  trabalhando_agora: number;
  em_intervalo: number;
  jornada_encerrada: number;
  sem_registro: number;
  ajustes_pendentes: number;
}

export interface EquipeMembroDia {
  colaborador: ColaboradorPonto;
  resumo_dia: ResumoDiaPonto;
  dias_trabalhados_mes?: number;
  dias_trabalhados_periodo?: number;
}

export interface PainelEquipeData {
  data: string;
  is_hoje: boolean;
  kpis: EquipeKpis;
  departamentos: DepartamentoResumo[];
  equipe: EquipeMembroDia[];
}

export interface EspelhoDiaItem {
  data: string;
  dia_mes: string;
  dia_semana: string;
  fim_de_semana: boolean;
  is_hoje: boolean;
  is_futuro: boolean;
  resumo: ResumoDiaPonto;
}

export interface AjustePonto {
  id: number;
  public_id: string;
  colaborador_public_id: string;
  colaborador_nome: string;
  departamento_nome: string;
  batida_id: number | null;
  acao: 'incluir' | 'editar' | 'excluir';
  data_referencia: string;
  tipo_batida: TipoBatida;
  horario_solicitado: string;
  motivo: string;
  status: 'pendente' | 'aprovado' | 'recusado';
  avaliado_por: string | null;
  avaliado_em: string | null;
  resposta_admin: string | null;
  created_at: string;
}

export interface EspelhoMensalData {
  colaborador: ColaboradorPonto;
  mes: string;
  totais: {
    dias_trabalhados: number;
    total_batidas: number;
    segundos_trabalhados: number;
    horas_trabalhadas_fmt: string;
    segundos_intervalo: number;
    intervalo_fmt: string;
  };
  dias: EspelhoDiaItem[];
  ajustes: AjustePonto[];
}

export interface TotemIdentificacaoData {
  colaborador: ColaboradorPonto;
  metodo: 'totem_pin' | 'totem_qr';
  resumo_dia: ResumoDiaPonto;
  servidor_agora: string;
}

export interface RegistroBatidaResult {
  batida: BatidaPonto;
  colaborador: ColaboradorPonto;
  resumo_dia: ResumoDiaPonto;
  servidor_agora: string;
}

export type TotemRedeMotivo =
  | 'authorized_wifi'
  | 'unrestricted'
  | 'not_configured'
  | 'wrong_wifi';

export interface TotemRedeConfig {
  ativo: boolean;
  configurado: boolean;
  nome_rede: string;
  allowed_ipv4: string | null;
  allowed_ipv6_prefix: string | null;
  allowed_extra_ips: string;
  updated_by: string | null;
  updated_at: string | null;
}

export interface TotemRedeAdminData {
  config: TotemRedeConfig;
  ip_atual: string;
  esta_na_rede_autorizada: boolean;
  motivo: TotemRedeMotivo;
}

export interface TotemClockResponse {
  servidor_agora: string;
  timestamp_ms: number;
  timezone: string;
  rede_autorizada: boolean;
  rede_motivo: TotemRedeMotivo;
  rede_nome: string;
  rede_mensagem: string;
  ip_verificado: string;
}
