import type { ColaboradorPonto } from '../types';

const UNIDADES = [
  '',
  'um',
  'dois',
  'três',
  'quatro',
  'cinco',
  'seis',
  'sete',
  'oito',
  'nove',
  'dez',
  'onze',
  'doze',
  'treze',
  'quatorze',
  'quinze',
  'dezesseis',
  'dezessete',
  'dezoito',
  'dezenove',
];

const DEZENAS = [
  '',
  '',
  'vinte',
  'trinta',
  'quarenta',
  'cinquenta',
  'sessenta',
  'setenta',
  'oitenta',
  'noventa',
];

const CENTENAS = [
  '',
  'cento',
  'duzentos',
  'trezentos',
  'quatrocentos',
  'quinhentos',
  'seiscentos',
  'setecentos',
  'oitocentos',
  'novecentos',
];

const MESES_EXTENSO = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

function inteiroAte999PorExtenso(n: number): string {
  if (n <= 0) return '';
  if (n === 100) return 'cem';
  if (n < 20) return UNIDADES[n];

  if (n < 100) {
    const d = Math.floor(n / 10);
    const u = n % 10;
    return u === 0 ? DEZENAS[d] : `${DEZENAS[d]} e ${UNIDADES[u]}`;
  }

  const c = Math.floor(n / 100);
  const resto = n % 100;
  return resto === 0
    ? CENTENAS[c]
    : `${CENTENAS[c]} e ${inteiroAte999PorExtenso(resto)}`;
}

function inteiroPorExtenso(n: number): string {
  if (n === 0) return 'zero';
  if (n < 1000) return inteiroAte999PorExtenso(n);

  const milhares = Math.floor(n / 1000);
  const resto = n % 1000;
  const prefixoMil =
    milhares === 1 ? 'mil' : `${inteiroAte999PorExtenso(milhares)} mil`;

  if (resto === 0) return prefixoMil;
  const conector = resto < 100 || resto % 100 === 0 ? ' e ' : ' ';
  return `${prefixoMil}${conector}${inteiroAte999PorExtenso(resto)}`;
}

export function valorMonetarioPorExtenso(valor: number): string {
  const seguro = Math.max(0, Math.round(valor * 100));
  const reais = Math.floor(seguro / 100);
  const centavos = seguro % 100;

  const partes: string[] = [];

  if (reais > 0) {
    partes.push(
      `${inteiroPorExtenso(reais)} ${reais === 1 ? 'real' : 'reais'}`
    );
  }

  if (centavos > 0) {
    partes.push(
      `${inteiroPorExtenso(centavos)} ${
        centavos === 1 ? 'centavo' : 'centavos'
      }`
    );
  }

  if (partes.length === 0) {
    return 'zero reais';
  }

  return partes.join(' e ');
}

export function formatDataPorExtenso(serverTime?: string | null): string {
  let d = new Date();
  if (serverTime) {
    const parsed = new Date(serverTime.replace(' ', 'T'));
    if (!Number.isNaN(parsed.getTime())) {
      d = parsed;
    }
  }
  const dia = String(d.getDate()).padStart(2, '0');
  const mes = MESES_EXTENSO[d.getMonth()] ?? '';
  const ano = d.getFullYear();
  return `${dia} de ${mes} de ${ano}`;
}

export function isColaboradorDiarista(colab: ColaboradorPonto): boolean {
  return (
    colab.modalidade_remuneracao === 'diarista' ||
    colab.tipo_contratacao?.toLowerCase() === 'diarista' ||
    colab.tipo_remuneracao === 'diaria' ||
    colab.tipo_remuneracao === 'horista'
  );
}
