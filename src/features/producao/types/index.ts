export type ComandaStatus = 'na_cozinha' | 'no_forno' | 'finalizada' | 'cancelada';

export interface Montador {
  id: string;
  nome: string;
  ativo: boolean;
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

export interface ComandaFormPayload {
  numeros: number[];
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
  competencia: string;
  status: 'aberto' | 'encerrado';
  abertoEm: string;
  encerradoEm?: string;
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
