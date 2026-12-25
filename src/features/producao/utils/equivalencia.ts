import type { ProdutosEspeciais } from '../types';

export interface EspecialConfig {
  key: keyof ProdutosEspeciais;
  label: string;
  regraLabel: string;
  pesoPizza: number;
  pesoPonto: number;
  destaqueAlerta?: boolean;
}

/**
 * Regras oficiais de equivalência dos produtos especiais exibidos no modal de comanda.
 */
export const PRODUTOS_ESPECIAIS_CONFIG: EspecialConfig[] = [
  {
    key: 'vulcao',
    label: 'Pizza vulcão',
    regraLabel: 'Cada unidade vale 2 pizzas',
    pesoPizza: 2,
    pesoPonto: 2,
  },
  {
    key: 'esfirras',
    label: 'Esfirras',
    regraLabel: '5 esfirras = 2 pizzas',
    pesoPizza: 0.4,
    pesoPonto: 0.4,
  },
  {
    key: 'doce',
    label: 'Pizza doce',
    regraLabel: 'Mapeia a produção de pizzas doces',
    pesoPizza: 1,
    pesoPonto: 1,
  },
  {
    key: 'batataRecheada',
    label: 'Batata recheada',
    regraLabel: 'Cada unidade vale 0,5 pizza',
    pesoPizza: 0.5,
    pesoPonto: 0.5,
  },
  {
    key: 'macarrao',
    label: 'Macarrão',
    regraLabel: 'Cada unidade vale 1 ponto',
    pesoPizza: 0,
    pesoPonto: 1,
    destaqueAlerta: true,
  },
  {
    key: 'recheios',
    label: 'Recheios',
    regraLabel: 'Cada unidade vale 1 ponto',
    pesoPizza: 0,
    pesoPonto: 1,
  },
];

export const EMPTY_ESPECIAIS: ProdutosEspeciais = {
  vulcao: 0,
  esfirras: 0,
  doce: 0,
  batataRecheada: 0,
  macarrao: 0,
  recheios: 0,
};

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Calcula a equivalência total em pizzas e em pontos de ranking.
 */
export function calcularEquivalencia(
  qtdPizzas: number,
  especiais: ProdutosEspeciais,
): { pizzasEquivalentes: number; pontosRanking: number; especiaisEquiv: number } {
  let especiaisPizzas = 0;
  let especiaisPontos = 0;

  for (const cfg of PRODUTOS_ESPECIAIS_CONFIG) {
    const qty = Math.max(0, Number(especiais[cfg.key] || 0));
    especiaisPizzas += qty * cfg.pesoPizza;
    especiaisPontos += qty * cfg.pesoPonto;
  }

  const basePizzas = Math.max(0, Number(qtdPizzas || 0));
  return {
    pizzasEquivalentes: roundTwo(basePizzas + especiaisPizzas),
    pontosRanking: roundTwo(basePizzas + especiaisPontos),
    especiaisEquiv: roundTwo(especiaisPontos),
  };
}
