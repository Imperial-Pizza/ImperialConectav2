export interface RelatorioCatalogoItem {
  id: string;
  codigo: string;
  titulo: string;
  categoria: string;
  descricao: string;
  tags: string[];
  disponivelEmBreve?: boolean;
}
