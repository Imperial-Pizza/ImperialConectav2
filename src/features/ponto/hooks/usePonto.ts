'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { pontoApi } from '../apis/pontoApi';
import type {
  AjustePonto,
  ColaboradorPonto,
  DepartamentoResumo,
  EspelhoMensalData,
  MeuHojeData,
  PainelEquipeData,
  PontoSubModule,
  TipoBatida,
} from '../types';

const REALTIME_POLL_MS = 4_000;

function currentYearMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function currentIsoDate(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(d.getDate()).padStart(2, '0')}`;
}

export function usePonto(activeSubModule: PontoSubModule = 'registrar') {
  const [meuHoje, setMeuHoje] = useState<MeuHojeData | null>(null);
  const [loadingHoje, setLoadingHoje] = useState(true);
  const [punching, setPunching] = useState(false);

  // Meu Espelho
  const [meuMes, setMeuMes] = useState<string>(currentYearMonth);
  const [meuEspelho, setMeuEspelho] = useState<EspelhoMensalData | null>(null);
  const [loadingMeuEspelho, setLoadingMeuEspelho] = useState(false);

  // Painel Equipe Online (ADM)
  const [equipeDate, setEquipeDate] = useState<string>(currentIsoDate);
  const [painelEquipe, setPainelEquipe] = useState<PainelEquipeData | null>(
    null
  );
  const [loadingEquipe, setLoadingEquipe] = useState(false);

  // Funcionários do Auth + Espelho Geral (ADM)
  const [funcionarios, setFuncionarios] = useState<ColaboradorPonto[]>([]);
  const [departamentos, setDepartamentos] = useState<DepartamentoResumo[]>([]);
  const [loadingFuncionarios, setLoadingFuncionarios] = useState(false);

  const [selectedColabId, setSelectedColabId] = useState<string>('');
  const [adminMes, setAdminMes] = useState<string>(currentYearMonth);
  const [adminEspelho, setAdminEspelho] = useState<EspelhoMensalData | null>(
    null
  );
  const [loadingAdminEspelho, setLoadingAdminEspelho] = useState(false);

  // Ajustes (ADM)
  const [ajustesStatusFiltro, setAjustesStatusFiltro] =
    useState<string>('pendente');
  const [ajustesAdmin, setAjustesAdmin] = useState<AjustePonto[]>([]);
  const [loadingAjustes, setLoadingAjustes] = useState(false);

  const inFlightRef = useRef(false);

  const carregarMeuHoje = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setLoadingHoje(true);
        const data = await pontoApi.obterMeuHoje();
        setMeuHoje(data);
        if (data.colaborador?.id && !selectedColabId) {
          setSelectedColabId(data.colaborador.id);
        }
      } finally {
        if (!silent) setLoadingHoje(false);
      }
    },
    [selectedColabId]
  );

  useEffect(() => {
    carregarMeuHoje(false).catch(() => {});
  }, [carregarMeuHoje]);

  const registrarMinhaBatida = useCallback(
    async (tipo?: TipoBatida, observacao?: string) => {
      setPunching(true);
      try {
        const res = await pontoApi.baterMeuPonto({ tipo, observacao });
        setMeuHoje((prev) =>
          prev
            ? {
                ...prev,
                resumo_dia: res.resumo_dia,
                servidor_agora: res.servidor_agora,
              }
            : prev
        );
        return res;
      } finally {
        setPunching(false);
      }
    },
    []
  );

  const carregarMeuEspelho = useCallback(
    async (mesTarget?: string, silent = false) => {
      const m = mesTarget ?? meuMes;
      if (!silent) setLoadingMeuEspelho(true);
      try {
        const data = await pontoApi.obterMeuEspelho(m);
        setMeuEspelho(data);
      } finally {
        if (!silent) setLoadingMeuEspelho(false);
      }
    },
    [meuMes]
  );

  const carregarPainelEquipe = useCallback(
    async (dataTarget?: string, silent = false) => {
      const dt = dataTarget ?? equipeDate;
      if (!silent) setLoadingEquipe(true);
      try {
        const res = await pontoApi.obterPainelEquipe({ data: dt });
        setPainelEquipe(res);
      } finally {
        if (!silent) setLoadingEquipe(false);
      }
    },
    [equipeDate]
  );

  const carregarFuncionarios = useCallback(
    async (silent = false) => {
      if (!silent) setLoadingFuncionarios(true);
      try {
        const res = await pontoApi.listarFuncionarios();
        setFuncionarios(res.funcionarios);
        setDepartamentos(res.departamentos);
        if (!selectedColabId && res.funcionarios.length > 0) {
          setSelectedColabId(res.funcionarios[0].id);
        }
      } finally {
        if (!silent) setLoadingFuncionarios(false);
      }
    },
    [selectedColabId]
  );

  const carregarEspelhoAdmin = useCallback(
    async (colabId?: string, mes?: string, silent = false) => {
      const targetId = colabId ?? selectedColabId;
      const targetMes = mes ?? adminMes;
      if (!targetId) return;

      if (!silent) setLoadingAdminEspelho(true);
      try {
        const res = await pontoApi.obterEspelhoColaborador(targetId, targetMes);
        setAdminEspelho(res);
      } finally {
        if (!silent) setLoadingAdminEspelho(false);
      }
    },
    [selectedColabId, adminMes]
  );

  const carregarAjustesAdmin = useCallback(
    async (statusTarget?: string, silent = false) => {
      if (!silent) setLoadingAjustes(true);
      try {
        const list = await pontoApi.listarAjustesAdmin(
          statusTarget ?? ajustesStatusFiltro
        );
        setAjustesAdmin(list);
      } finally {
        if (!silent) setLoadingAjustes(false);
      }
    },
    [ajustesStatusFiltro]
  );

  // Atualização silenciosa em tempo real (a cada 4s e ao focar a janela)
  const silentRealtimeTick = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    try {
      await carregarMeuHoje(true);
      if (activeSubModule === 'meu-espelho') {
        await carregarMeuEspelho(undefined, true);
      } else if (activeSubModule === 'equipe') {
        await carregarPainelEquipe(undefined, true);
      } else if (activeSubModule === 'espelho-equipe') {
        await carregarFuncionarios(true);
        await carregarEspelhoAdmin(undefined, undefined, true);
      } else if (activeSubModule === 'ajustes') {
        await carregarAjustesAdmin(undefined, true);
      } else if (activeSubModule === 'credenciais') {
        await carregarFuncionarios(true);
      }
    } catch {
      // Mantém estado atual em caso de oscilação momentânea
    } finally {
      inFlightRef.current = false;
    }
  }, [
    activeSubModule,
    carregarMeuHoje,
    carregarMeuEspelho,
    carregarPainelEquipe,
    carregarFuncionarios,
    carregarEspelhoAdmin,
    carregarAjustesAdmin,
  ]);

  useEffect(() => {
    const poll = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void silentRealtimeTick();
      }
    }, REALTIME_POLL_MS);

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void silentRealtimeTick();
      }
    };

    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      window.clearInterval(poll);
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [silentRealtimeTick]);

  return {
    meuHoje,
    loadingHoje,
    punching,
    carregarMeuHoje,
    registrarMinhaBatida,

    meuMes,
    setMeuMes,
    meuEspelho,
    loadingMeuEspelho,
    carregarMeuEspelho,

    equipeDate,
    setEquipeDate,
    painelEquipe,
    loadingEquipe,
    carregarPainelEquipe,

    funcionarios,
    departamentos,
    loadingFuncionarios,
    carregarFuncionarios,

    selectedColabId,
    setSelectedColabId,
    adminMes,
    setAdminMes,
    adminEspelho,
    loadingAdminEspelho,
    carregarEspelhoAdmin,

    ajustesStatusFiltro,
    setAjustesStatusFiltro,
    ajustesAdmin,
    loadingAjustes,
    carregarAjustesAdmin,
  };
}
