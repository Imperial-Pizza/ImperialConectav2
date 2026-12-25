export const CATEGORIAS_INSUMO = [
  'Massas',
  'Frios & Laticínios',
  'Molhos',
  'Embutidos',
  'Carnes',
  'Recheios',
  'Hortifrúti',
  'Bebidas',
] as const;

export const CATEGORIAS_FORNECEDOR = [
  'Massas & Farinhas',
  'Frios & Laticínios',
  'Molhos & Conservas',
  'Embutidos & Carnes',
  'Hortifrúti & Frescos',
  'Bebidas & Adega',
  'Embalagens & Descartáveis',
  'Gás & Manutenção',
  'Outros',
] as const;

export const UNIDADES_INSUMO = ['kg', 'un', 'L'] as const;

export const PRECO_LABEL_POR_UNIDADE: Record<string, string> = {
  kg: 'Preço por Quilo',
  un: 'Preço por Unidade',
  L: 'Preço por Litro',
  g: 'Preço por Grama',
  ml: 'Preço por Mililitro',
};

/** Retorna o rótulo descritivo do preço de acordo com a unidade do insumo. */
export function getPrecoLabelPorUnidade(unidade: string): string {
  return PRECO_LABEL_POR_UNIDADE[unidade] ?? `Preço por ${unidade}`;
}

export const FILTRO_TODAS = 'Todas';

export const CATEGORIAS_PRODUTO_PESADO = [
  'Queijos & Frios',
  'Carnes & Embutidos',
  'Massas & Bases',
  'Molhos & Recheios',
  'Vegetais & Porções',
] as const;

/** Faixa saudável de CMV para pizzarias (% sobre o faturamento) */
export const META_CMV = { min: 25, max: 30 } as const;

