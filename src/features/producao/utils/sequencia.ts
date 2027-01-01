import type { Comanda, SequenciaComandas } from '../types';

/**
 * Analisa os números de comandas já registradas e retorna:
 * - `faltantes`: lacunas recentes na numeração (para evitar comandas puladas)
 * - `seguintes`: próximos 8 números após a maior comanda registrada
 */
export function calcularSequenciaComandas(
  comandas: Comanda[],
  limiteFaltantes = 10,
  janelaAnalise = 200,
): SequenciaComandas {
  if (comandas.length === 0) {
    return {
      faltantes: [],
      seguintes: [1, 2, 3, 4, 5, 6, 7, 8],
    };
  }

  const numeros = new Set(comandas.map((c) => c.numero).filter((n) => n > 0));
  const maxNumero = Math.max(...numeros);
  const inicioJanela = Math.max(1, maxNumero - janelaAnalise);

  const faltantes: number[] = [];
  for (let n = inicioJanela; n < maxNumero; n += 1) {
    if (!numeros.has(n)) {
      faltantes.push(n);
    }
  }

  const faltantesRecentes = faltantes.slice(-limiteFaltantes);
  const seguintes = Array.from({ length: 8 }, (_, idx) => maxNumero + idx + 1);

  return {
    faltantes: faltantesRecentes,
    seguintes,
  };
}

/**
 * Faz o parse de uma string de comandas como "7, 8, 9" (ou com atalho "1, 2, 3=4, 5" / "3:4")
 * retornando a lista única de números válidos e eventuais quantidades individuais digitadas inline.
 */
export function parseComandasInput(input: string): {
  numeros: number[];
  inlineQtdMap: Record<number, number>;
} {
  const tokens = input
    .split(/[,\s;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const numerosSet = new Set<number>();
  const inlineQtdMap: Record<number, number> = {};

  for (const token of tokens) {
    const match = /^(\d+)(?:[:=](\d+))?$/.exec(token);
    if (!match) continue;
    const numero = Number.parseInt(match[1], 10);
    if (!Number.isInteger(numero) || numero <= 0) continue;
    numerosSet.add(numero);
    if (match[2] !== undefined) {
      const qtd = Number.parseInt(match[2], 10);
      if (Number.isInteger(qtd) && qtd >= 0) {
        inlineQtdMap[numero] = qtd;
      }
    }
  }

  return {
    numeros: Array.from(numerosSet),
    inlineQtdMap,
  };
}

/**
 * Faz o parse de uma string de comandas como "7, 8, 9" em lista única de números válidos.
 */
export function parseNumerosComanda(input: string): number[] {
  return parseComandasInput(input).numeros;
}
