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
 * Faz o parse de uma string de comandas como "7, 8, 9" em lista ordenada e única de números válidos.
 */
export function parseNumerosComanda(input: string): number[] {
  const parts = input
    .split(/[,\s;]+/)
    .map((s) => Number.parseInt(s.trim(), 10))
    .filter((n) => Number.isInteger(n) && n > 0);

  return Array.from(new Set(parts));
}
