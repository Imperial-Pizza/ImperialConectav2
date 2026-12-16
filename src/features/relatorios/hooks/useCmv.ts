import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAutoRefresh } from '@/lib/hooks/useAutoRefresh';
import { estoqueApi } from '@/features/estoque/apis/estoqueApi';
import {
  calcularCmv,
  CMV_INICIAL,
  CMV_PERIODOS_CONFIG,
  CMV_VALORES_ZERADOS,
} from '@/features/estoque/services/estoqueService';
import type { CmvOrigemDados, CmvPeriodoTipo, CmvValores, Insumo } from '@/features/estoque/types';

const MESES_NOMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const MESES_CURTOS = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function obterLimitesDoMes(anoMes: string): { inicio: string; fim: string } {
  const [anoStr, mesStr] = anoMes.split('-');
  const ano = Number(anoStr);
  const mes = Number(mesStr);
  if (!ano || !mes || mes < 1 || mes > 12) {
    const hoje = new Date();
    const y = hoje.getFullYear();
    const m = hoje.getMonth() + 1;
    const ultimoDia = new Date(y, m, 0).getDate();
    return {
      inicio: `${y}-${pad2(m)}-01`,
      fim: `${y}-${pad2(m)}-${pad2(ultimoDia)}`,
    };
  }
  const ultimoDia = new Date(ano, mes, 0).getDate();
  return {
    inicio: `${ano}-${pad2(mes)}-01`,
    fim: `${ano}-${pad2(mes)}-${pad2(ultimoDia)}`,
  };
}

function detectarMesCompleto(inicio: string, fim: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(inicio) || !/^\d{4}-\d{2}-\d{2}$/.test(fim)) {
    return '';
  }
  const anoMes = inicio.slice(0, 7);
  if (fim.slice(0, 7) !== anoMes) return '';
  const limites = obterLimitesDoMes(anoMes);
  return inicio === limites.inicio && fim === limites.fim ? anoMes : '';
}

export function formatarDataBrCurta(isoDate?: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

function calcularDiasIntervalo(inicio: string, fim: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(inicio) || !/^\d{4}-\d{2}-\d{2}$/.test(fim)) {
    return 30;
  }
  const [y1, m1, d1] = inicio.split('-').map(Number);
  const [y2, m2, d2] = fim.split('-').map(Number);
  const dt1 = new Date(y1, m1 - 1, d1);
  const dt2 = new Date(y2, m2 - 1, d2);
  const diffMs = dt2.getTime() - dt1.getTime();
  if (diffMs < 0) return 0;
  return Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1;
}

export interface MesAtalhoItem {
  anoMes: string;
  labelCurto: string;
  labelLongo: string;
  isMesAtual: boolean;
}

function gerarMesesRecentes(qtd: number = 6): MesAtalhoItem[] {
  const hoje = new Date();
  const itens: MesAtalhoItem[] = [];
  for (let i = 0; i < qtd; i++) {
    const ref = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    const ano = ref.getFullYear();
    const mesIdx = ref.getMonth();
    const anoMes = `${ano}-${pad2(mesIdx + 1)}`;
    itens.push({
      anoMes,
      labelCurto: `${MESES_CURTOS[mesIdx]}/${String(ano).slice(-2)}`,
      labelLongo: `${MESES_NOMES[mesIdx]} de ${ano}`,
      isMesAtual: i === 0,
    });
  }
  return itens;
}

export function useCmv(insumos: Insumo[] = [], initial: CmvValores = CMV_INICIAL) {
  const mesAnteriorDefault = useMemo(() => {
    const hoje = new Date();
    const mesPassado = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);
    return `${mesPassado.getFullYear()}-${pad2(mesPassado.getMonth() + 1)}`;
  }, []);

  const limitesIniciais = useMemo(
    () => obterLimitesDoMes(mesAnteriorDefault),
    [mesAnteriorDefault]
  );

  const [periodo, setPeriodo] = useState<CmvPeriodoTipo>('mensal');
  const [origem, setOrigem] = useState<CmvOrigemDados>('estoque_real');
  const [dataInicio, setDataInicio] = useState<string>(limitesIniciais.inicio);
  const [dataFim, setDataFim] = useState<string>(limitesIniciais.fim);
  const [mesReferencia, setMesReferencia] = useState<string>(mesAnteriorDefault);
  const [carregando, setCarregando] = useState<boolean>(false);
  const [erroPeriodo, setErroPeriodo] = useState<string | null>(null);

  const mesesRecentes = useMemo(() => gerarMesesRecentes(6), []);

  const [periodosValores, setPeriodosValores] = useState<Record<CmvPeriodoTipo, CmvValores>>({
    diario: { ...CMV_PERIODOS_CONFIG.diario.valoresPadrao },
    semanal: { ...CMV_PERIODOS_CONFIG.semanal.valoresPadrao },
    quinzenal: { ...CMV_PERIODOS_CONFIG.quinzenal.valoresPadrao },
    mensal: { ...initial },
    trimestral: { ...CMV_PERIODOS_CONFIG.trimestral.valoresPadrao },
    anual: { ...CMV_PERIODOS_CONFIG.anual.valoresPadrao },
    personalizado: { ...CMV_PERIODOS_CONFIG.personalizado.valoresPadrao },
  });

  const buscarApuracao = useCallback(
    async (
      periodoAlvo: CmvPeriodoTipo,
      inicioCustom: string,
      fimCustom: string,
      silent = false
    ): Promise<CmvValores | null> => {
      if (periodoAlvo === 'personalizado') {
        if (!inicioCustom || !fimCustom) {
          setErroPeriodo('Selecione a data inicial e a data final.');
          return null;
        }
        if (inicioCustom > fimCustom) {
          setErroPeriodo('A data inicial não pode ser maior que a data final.');
          return null;
        }
      }
      setErroPeriodo(null);
      if (!silent) setCarregando(true);

      try {
        const dados = await estoqueApi.apurarCmv(
          periodoAlvo,
          periodoAlvo === 'personalizado'
            ? { dataInicio: inicioCustom, dataFim: fimCustom }
            : undefined
        );
        if (!dados) return null;

        return {
          estoqueInicial: Number(dados.estoqueInicial ?? 0),
          comprasPeriodo: Number(dados.comprasPeriodo ?? 0),
          estoqueFinal: Number(dados.estoqueFinal ?? 0),
          faturamentoTotal: Number(dados.faturamentoTotal ?? 0),
          origemDados: 'estoque_real',
          dataInicio: dados.dataInicio || dados.data_inicio || inicioCustom,
          dataFim: dados.dataFim || dados.data_fim || fimCustom,
          dias: Number(dados.dias ?? CMV_PERIODOS_CONFIG[periodoAlvo].dias),
          saidasPeriodo: Number(dados.saidasPeriodo ?? dados.saidas ?? 0),
          totalMovimentacoes: Number(dados.totalMovimentacoes ?? dados.total_movimentacoes ?? 0),
          isPeriodoPassado: Boolean(dados.isPeriodoPassado ?? dados.is_periodo_passado),
        };
      } finally {
        if (!silent) setCarregando(false);
      }
    },
    []
  );

  // Atualização automática silenciosa do CMV a cada 30s quando sincronizado ao estoque real
  useAutoRefresh(
    async () => {
      const novosValores = await buscarApuracao(periodo, dataInicio, dataFim, true);
      if (novosValores) {
        setPeriodosValores((prev) => ({
          ...prev,
          [periodo]: novosValores,
        }));
      }
    },
    {
      intervalMs: 30_000,
      enabled: origem === 'estoque_real',
      immediate: false,
    }
  );

  // Atualiza os valores a partir do estoque real / backend sempre que houver insumos, mudar o período ou datas
  useEffect(() => {
    let active = true;

    if (origem === 'estoque_real') {
      buscarApuracao(periodo, dataInicio, dataFim)
        .then((novosValores) => {
          if (active && novosValores) {
            setPeriodosValores((prev) => ({
              ...prev,
              [periodo]: novosValores,
            }));
          }
        })
        .catch(() => {
          if (active) {
            setPeriodosValores((prev) => ({
              ...prev,
              [periodo]: { ...CMV_VALORES_ZERADOS, origemDados: 'estoque_real' },
            }));
          }
        });
    }

    return () => {
      active = false;
    };
  }, [insumos, periodo, origem, dataInicio, dataFim, buscarApuracao]);

  const selecionarMes = useCallback((anoMes: string) => {
    const limites = obterLimitesDoMes(anoMes);
    setOrigem('estoque_real');
    setMesReferencia(anoMes);
    setDataInicio(limites.inicio);
    setDataFim(limites.fim);
    setPeriodo('personalizado');
  }, []);

  const navegarMes = useCallback(
    (delta: number) => {
      const base = mesReferencia || dataInicio.slice(0, 7);
      const [anoStr, mesStr] = base.split('-');
      const ref = new Date(Number(anoStr), Number(mesStr) - 1 + delta, 1);
      const novoAnoMes = `${ref.getFullYear()}-${pad2(ref.getMonth() + 1)}`;
      selecionarMes(novoAnoMes);
    },
    [mesReferencia, dataInicio, selecionarMes]
  );

  const atualizarIntervaloDatas = useCallback((novoInicio: string, novoFim: string) => {
    setOrigem('estoque_real');
    setDataInicio(novoInicio);
    setDataFim(novoFim);
    setMesReferencia(detectarMesCompleto(novoInicio, novoFim));
    setPeriodo('personalizado');
  }, []);

  const valores = periodosValores[periodo];

  const resultado = useMemo(() => calcularCmv(valores), [valores]);

  const updateValor = (campo: keyof CmvValores, valor: number) => {
    setOrigem('manual');
    setPeriodosValores((prev) => ({
      ...prev,
      [periodo]: {
        ...prev[periodo],
        [campo]: valor,
        origemDados: 'manual',
      },
    }));
  };

  const puxarDoEstoqueReal = () => {
    setOrigem('estoque_real');
    buscarApuracao(periodo, dataInicio, dataFim)
      .then((novosValores) => {
        if (novosValores) {
          setPeriodosValores((prev) => ({
            ...prev,
            [periodo]: novosValores,
          }));
        }
      })
      .catch(() => {
        setPeriodosValores((prev) => ({
          ...prev,
          [periodo]: { ...CMV_VALORES_ZERADOS, origemDados: 'estoque_real' },
        }));
      });
  };

  const resetValoresPadrao = () => {
    setOrigem('manual');
    setPeriodosValores((prev) => ({
      ...prev,
      [periodo]: { ...CMV_PERIODOS_CONFIG[periodo].valoresPadrao, origemDados: 'manual' },
    }));
  };

  const configPeriodo = useMemo(() => {
    if (periodo !== 'personalizado') {
      return CMV_PERIODOS_CONFIG[periodo];
    }

    const diasCalc = valores.dias || calcularDiasIntervalo(dataInicio, dataFim) || 1;

    if (mesReferencia && /^\d{4}-\d{2}$/.test(mesReferencia)) {
      const [anoStr, mesStr] = mesReferencia.split('-');
      const nomeMes = MESES_NOMES[Number(mesStr) - 1] || mesReferencia;
      return {
        nome: `${nomeMes}/${anoStr}`,
        dias: diasCalc,
        subtitulo: `Fechamento mensal de ${formatarDataBrCurta(dataInicio)} até ${formatarDataBrtaOuFallback(dataFim)}`,
        valoresPadrao: CMV_PERIODOS_CONFIG.personalizado.valoresPadrao,
      };
    }

    const iniBr = formatarDataBrCurta(dataInicio);
    const fimBr = formatarDataBrCurta(dataFim);
    return {
      nome: iniBr && fimBr ? `${iniBr} a ${fimBr}` : 'Personalizado',
      dias: diasCalc,
      subtitulo:
        iniBr && fimBr
          ? `Apuração personalizada de ${iniBr} até ${fimBr}`
          : CMV_PERIODOS_CONFIG.personalizado.subtitulo,
      valoresPadrao: CMV_PERIODOS_CONFIG.personalizado.valoresPadrao,
    };
  }, [periodo, mesReferencia, dataInicio, dataFim, valores.dias]);

  return {
    periodo,
    setPeriodo,
    valores,
    resultado,
    origem,
    setOrigem,
    updateValor,
    puxarDoEstoqueReal,
    resetValoresPadrao,
    configPeriodo,
    dataInicio,
    dataFim,
    mesReferencia,
    mesesRecentes,
    selecionarMes,
    navegarMes,
    atualizarIntervaloDatas,
    carregando,
    erroPeriodo,
  };
}

function formatarDataBrtaOuFallback(isoDate?: string): string {
  return formatarDataBrCurta(isoDate) || isoDate || '';
}

export type UseCmvReturn = ReturnType<typeof useCmv>;
