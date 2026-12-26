export interface RelatorioCatalogoItem {
  id: string;
  codigo: string;
  titulo: string;
  categoria: string;
  descricao: string;
  tags: string[];
  disponivelEmBreve?: boolean;
}

export interface CmvFechamentoItem {
  id: number;
  periodoTipo: string;
  dataInicio: string;
  dataFim: string;
  estoqueInicial: number;
  compras: number;
  estoqueFinal: number;
  cmvValor: number;
  faturamento: number;
  cmvPercentual: number;
  margemValor: number;
  statusDiagnostico: string;
  responsavel: string;
  observacoes: string | null;
  createdAt: string | null;
}

export interface MovimentacaoEstoqueItem {
  id: number;
  insumoId: number;
  insumoNome: string;
  insumoCodigo: string;
  unidade: string;
  tipo: 'entrada' | 'saida' | string;
  quantidade: number;
  saldoAnterior: number;
  saldoNovo: number;
  origem: string;
  motivo: string;
  usuario: string;
  createdAt: string;
}
