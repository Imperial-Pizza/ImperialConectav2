export type ComandaStatus = 'na_cozinha' | 'no_forno' | 'finalizada' | 'cancelada';

export type EstadoCozinha = 'aguardando_montador' | 'aberta' | 'encerrada';

export interface Montador {
  id: string;
  nome: string;
  cargo?: string;
  ativo: boolean;
  presente?: boolean;
  statusPonto?: 'trabalhando' | 'em_intervalo' | 'encerrado' | 'ausente';
  ultimaBatidaHora?: string | null;
}

export interface LiberacaoCozinha {
  estado: EstadoCozinha;
  liberada: boolean;
  montadoresCadastrados: number;
  montadoresPresentesCount: number;
  montadoresPresentesNomes: string[];
  motivo: string;
}

export interface ProdutosEspeciais {
  vulcao: number;
  esfirras: number;
  doce: number;
  batataRecheada: number;
  macarrao: number;
  recheios: number;
}

export interface Comanda {
  id: string;
  turnoId: string;
  numero: number;
  montadorId: string;
  montadorNome: string;
  status: ComandaStatus;
  qtdPizzas: number;
  especiais: ProdutosEspeciais;
  pizzasEquivalentes: number;
  pontosRanking: number;
  observacao?: string;
  errosCount: number;
  createdAt: string;
  entrouFornoEm?: string;
  finalizadaEm?: string;
}

export interface ComandaItemInput {
  numero: number;
  qtdPizzas: number;
  especiais: ProdutosEspeciais;
}

export interface ComandaFormPayload {
  numeros: number[];
  itens?: ComandaItemInput[];
  montadorId: string;
  montadorNome: string;
  qtdPizzas: number;
  jaEntrouForno: boolean;
  observacao?: string;
  especiais: ProdutosEspeciais;
}

export interface ComandaErro {
  id: string;
  comandaId: string;
  numeroComanda: number;
  montadorNome: string;
  tipoErro: string;
  descricao?: string;
  createdAt: string;
}

export interface TurnoCozinha {
  id: string;
  dataReferencia?: string;
  competencia: string;
  status: 'aberto' | 'encerrado' | 'aguardando_montador';
  abertoEm: string;
  abertoPorNome?: string | null;
  encerradoEm?: string;
  liberacao?: LiberacaoCozinha;
}

export interface MetricasProducao {
  totalComandas: number;
  totalPizzas: number;
  noForno: number;
  vulcao: number;
  esfirras: number;
  doces: number;
  erros: number;
}

export interface SequenciaComandas {
  faltantes: number[];
  seguintes: number[];
}

export type ViewMode = 'list' | 'grid';

export interface RelatorioMontadorComandaDetalhe {
  id: string;
  numeroComanda: number;
  dataReferencia: string;
  pizzasBase: number;
  pizzasEquivalentes: number;
  pontosRanking: number;
  status: string;
  erros: Array<{
    tipoErro: string;
    descricao: string | null;
  }>;
}

export interface RelatorioRankingItem {
  posicao: number;
  montadorId: string;
  montadorNome: string;
  comandas: number;
  finalizadas: number;
  diasTrabalhados?: number;
  comandasDetalhe?: RelatorioMontadorComandaDetalhe[];
  pizzasBase: number;
  vulcao: number;
  esfirras: number;
  doces: number;
  batataRecheada: number;
  macarrao: number;
  recheios: number;
  pizzasEquivalentes: number;
  pontosRanking: number;
  erros: number;
  taxaAcerto: number;
}

export interface RelatorioRankingResponse {
  periodo: { inicio: string; fim: string };
  totais: {
    comandas: number;
    pizzasBase: number;
    pizzasEquivalentes: number;
    pontosRanking: number;
    vulcao: number;
    esfirras: number;
    doces: number;
    batataRecheada: number;
    macarrao: number;
    recheios: number;
    erros: number;
  };
  ranking: RelatorioRankingItem[];
}

export interface RelatorioErrosResponse {
  periodo: { inicio: string; fim: string };
  totalErros: number;
  porTipo: Array<{ tipo: string; quantidade: number }>;
  porMontador: Array<{ montadorNome: string; quantidade: number }>;
  itens: Array<{
    id: string;
    comandaId: string;
    numeroComanda: number;
    dataReferencia: string;
    montadorNome: string;
    tipoErro: string;
    descricao: string | null;
    createdAt: string;
  }>;
}

export interface RelatorioTurnosResponse {
  periodo: { inicio: string; fim: string };
  totais: {
    turnos: number;
    comandas: number;
    pizzasEquivalentes: number;
    erros: number;
    mediaPreparoMin: number | null;
    mediaFornoMin: number | null;
  };
  turnos: Array<{
    id: string;
    dataReferencia: string;
    competencia: string;
    status: 'aberto' | 'encerrado';
    abertoPorNome: string | null;
    abertoEm: string | null;
    encerradoEm: string | null;
    duracaoMinutos: number | null;
    totalComandas: number;
    pizzasEquivalentes: number;
    pontosRanking: number;
    totalErros: number;
    mediaPreparoMin: number | null;
    mediaFornoMin: number | null;
  }>;
}

export interface RelatorioResumoResponse {
  periodo: { inicio: string; fim: string };
  ranking: Omit<RelatorioRankingResponse, 'periodo'>;
  erros: Omit<RelatorioErrosResponse, 'periodo'>;
  turnos: Omit<RelatorioTurnosResponse, 'periodo'>;
}

