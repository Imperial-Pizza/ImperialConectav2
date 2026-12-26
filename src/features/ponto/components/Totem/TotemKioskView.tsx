'use client';

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  Coffee,
  Delete,
  Fingerprint,
  Loader2,
  LogIn,
  LogOut,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { invalidatePublicIpCache, pontoApi } from '../../apis/pontoApi';
import { useLiveClock } from '../../hooks/useLiveClock';
import {
  STATUS_DIA_META,
  TIPO_BATIDA_BADGE,
  TIPO_BATIDA_LABELS,
  TIPO_BATIDA_SHORT,
  formatCpf,
  formatDateBr,
} from '../../utils/pontoFormatters';
import { isColaboradorDiarista } from '../../utils/contratoDiarista';
import { DiaristaContratoStep } from './DiaristaContratoStep';
import type {
  RegistroBatidaResult,
  TipoBatida,
  TotemIdentificacaoData,
  TotemRedeMotivo,
} from '../../types';

const TIPOS_ORDER: { tipo: TipoBatida; icon: LucideIcon }[] = [
  { tipo: 'entrada', icon: LogIn },
  { tipo: 'saida_intervalo', icon: Coffee },
  { tipo: 'volta_intervalo', icon: Play },
  { tipo: 'saida', icon: LogOut },
];

export default function TotemKioskView() {
  const [serverTime, setServerTime] = useState<string | null>(null);
  const { timeStr, dateFullStr } = useLiveClock(serverTime);

  const [cpf, setCpf] = useState('');
  const [busy, setBusy] = useState(false);

  // Etapa de confirmação e comprovante
  const [identificado, setIdentificado] =
    useState<TotemIdentificacaoData | null>(null);
  const [tipoEscolhido, setTipoEscolhido] = useState<TipoBatida>('entrada');
  const [comprovante, setComprovante] = useState<RegistroBatidaResult | null>(
    null
  );

  // Estado da trava de rede Wi-Fi exclusiva da loja
  const [verificandoRede, setVerificandoRede] = useState(true);
  const [redeAutorizada, setRedeAutorizada] = useState<boolean>(true);
  const [redeMotivo, setRedeMotivo] =
    useState<TotemRedeMotivo>('authorized_wifi');
  const [redeNome, setRedeNome] = useState('Wi-Fi Imperial Pizza');
  const [redeMensagem, setRedeMensagem] = useState('');

  const resetFluxo = useCallback(() => {
    setComprovante(null);
    setIdentificado(null);
    setCpf('');
  }, []);

  const verificarRedeERelogio = useCallback(
    async (forceIpRefresh = false) => {
      if (forceIpRefresh) {
        setVerificandoRede(true);
        invalidatePublicIpCache();
      }
      try {
        const res = await pontoApi.totemClock(forceIpRefresh);
        setServerTime(res.servidor_agora);
        setRedeAutorizada(res.rede_autorizada);
        setRedeMotivo(res.rede_motivo);
        setRedeNome(res.rede_nome || 'Wi-Fi Imperial Pizza');
        setRedeMensagem(res.rede_mensagem || '');
        if (!res.rede_autorizada) {
          resetFluxo();
        }
      } catch {
        // Mantém estado anterior caso haja oscilação momentânea
      } finally {
        setVerificandoRede(false);
      }
    },
    [resetFluxo]
  );

  // Verifica Wi-Fi ao abrir, a cada 20s e imediatamente ao trocar de rede (Wi-Fi <-> 4G)
  useEffect(() => {
    void verificarRedeERelogio(true);

    const interval = window.setInterval(() => {
      void verificarRedeERelogio(true);
    }, 20000);

    const onNetworkChange = () => {
      void verificarRedeERelogio(true);
    };

    window.addEventListener('online', onNetworkChange);
    const navConn = (
      navigator as Navigator & {
        connection?: {
          addEventListener?: (type: string, fn: () => void) => void;
          removeEventListener?: (type: string, fn: () => void) => void;
        };
      }
    ).connection;
    navConn?.addEventListener?.('change', onNetworkChange);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('online', onNetworkChange);
      navConn?.removeEventListener?.('change', onNetworkChange);
    };
  }, [verificarRedeERelogio]);

  // Auto-reset do comprovante após 5 segundos para o próximo funcionário da fila
  useEffect(() => {
    if (!comprovante) return;
    const t = window.setTimeout(() => {
      resetFluxo();
    }, 5000);
    return () => window.clearTimeout(t);
  }, [comprovante, resetFluxo]);

  const handleIdentificarCpf = useCallback(async () => {
    if (cpf.length !== 11 || busy || !redeAutorizada) return;
    setBusy(true);
    try {
      const res = await pontoApi.totemIdentificar({ cpf });
      setIdentificado(res);
      setTipoEscolhido(res.resumo_dia.proxima_batida);
      setServerTime(res.servidor_agora);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'CPF não encontrado.';
      toast.error(msg);
      setCpf('');
      if (msg.toLowerCase().includes('wi-fi')) {
        void verificarRedeERelogio(true);
      }
    } finally {
      setBusy(false);
    }
  }, [cpf, busy, redeAutorizada, verificarRedeERelogio]);

  // Suporte a teclado numérico físico e colar CPF
  useEffect(() => {
    if (!redeAutorizada || verificandoRede || identificado || comprovante) {
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        setCpf((prev) => (prev.length < 11 ? prev + e.key : prev));
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setCpf((prev) => prev.slice(0, -1));
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setCpf('');
      } else if (e.key === 'Enter' && cpf.length === 11) {
        e.preventDefault();
        void handleIdentificarCpf();
      }
    };

    const onPaste = (e: ClipboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const pasted = e.clipboardData?.getData('text') ?? '';
      const digits = pasted.replace(/\D/g, '').slice(0, 11);
      if (digits) {
        e.preventDefault();
        setCpf(digits);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('paste', onPaste);
    };
  }, [
    redeAutorizada,
    verificandoRede,
    identificado,
    comprovante,
    cpf.length,
    handleIdentificarCpf,
  ]);

  const handleDigit = (d: string) => {
    if (cpf.length >= 11) return;
    setCpf((prev) => prev + d);
  };

  const handleConfirmarBatida = async (observacaoExtra?: string) => {
    if (!identificado || busy) return;
    setBusy(true);
    try {
      const payload =
        identificado.metodo === 'totem_qr'
          ? {
              qr_token: identificado.colaborador.credencial?.qr_token,
              tipo: tipoEscolhido,
              ...(observacaoExtra ? { observacao: observacaoExtra } : {}),
            }
          : {
              cpf,
              tipo: tipoEscolhido,
              ...(observacaoExtra ? { observacao: observacaoExtra } : {}),
            };

      const res = await pontoApi.totemBater(payload);
      setComprovante(res);
      setServerTime(res.servidor_agora);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Falha ao confirmar batida.';
      toast.error(msg);
      if (msg.toLowerCase().includes('wi-fi')) {
        void verificarRedeERelogio(true);
      }
    } finally {
      setBusy(false);
    }
  };

  const isIdentificadoDiarista = identificado
    ? isColaboradorDiarista(identificado.colaborador)
    : false;
  const exigeContratoDiarista =
    Boolean(identificado) &&
    isIdentificadoDiarista &&
    (identificado?.resumo_dia.batidas.length ?? 0) === 0;
  // Foto de entrada obrigatória na 1ª batida do dia para TODOS os colaboradores
  const exigeFotoEntrada =
    Boolean(identificado) &&
    (identificado?.resumo_dia.batidas.length ?? 0) === 0;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans antialiased selection:bg-red-600 selection:text-white flex items-center justify-center select-none">
      <Toaster position="top-center" />

      {/* Conteúdo Central em 2 Colunas para Tablets / Desktop */}
      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 w-full items-stretch">
          {/* COLUNA ESQUERDA: Relógio Oficial + Orientações do Quiosque */}
          <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-7 shadow-xs flex flex-col justify-between gap-6">
            <div className="space-y-5">
              {/* Relógio Digital */}
              <div className="rounded-2xl bg-slate-50/80 border border-slate-200/80 p-5 sm:p-6 text-center lg:text-left space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400">
                  <Clock className="w-3.5 h-3.5 text-red-600" />
                  <span>Horário Oficial Imperial</span>
                </div>

                <div className="text-4xl sm:text-5xl xl:text-6xl font-black font-mono tracking-tight tabular-nums text-slate-900 leading-none pt-1">
                  {timeStr}
                </div>

                <p className="text-xs font-bold text-slate-500 capitalize pt-1">
                  {dateFullStr}
                </p>
              </div>

              {/* Passo a Passo Rápido (oculto em telas muito pequenas para priorizar o teclado) */}
              <div className="hidden sm:block space-y-3">
                <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Como registrar seu ponto
                </span>

                <div className="space-y-2.5">
                  {[
                    {
                      step: '01',
                      title: 'Identifique-se',
                      desc: 'Digite os 11 números do seu CPF no teclado numérico ao lado.',
                    },
                    {
                      step: '02',
                      title: 'Confira o turno',
                      desc: 'O sistema sugere automaticamente sua próxima batida do dia.',
                    },
                    {
                      step: '03',
                      title: 'Confirme na tela',
                      desc: 'Seu comprovante aparece na hora e já atualiza seu espelho.',
                    },
                  ].map((item) => (
                    <div
                      key={item.step}
                      className="flex items-start gap-3 p-3 rounded-2xl border border-slate-100 bg-slate-50/50"
                    >
                      <span className="w-7 h-7 rounded-xl bg-slate-900 text-white text-[10px] font-black font-mono flex items-center justify-center shrink-0">
                        {item.step}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-black text-slate-900">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-slate-500 leading-snug">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Aviso de Segurança / Status do Wi-Fi */}
            <div className="hidden lg:flex items-center gap-3 rounded-2xl bg-slate-900 text-white p-4 shadow-sm">
              <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                {redeAutorizada ? (
                  <Wifi className="w-4 h-4 text-emerald-400" />
                ) : (
                  <WifiOff className="w-4 h-4 text-red-400" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-black truncate">
                  {redeAutorizada
                    ? `Rede Autorizada • ${redeNome}`
                    : 'Fora do Wi-Fi Autorizado'}
                </p>
                <p className="text-[11px] text-slate-300 leading-snug">
                  {redeAutorizada
                    ? 'Terminal exclusivo conectado ao Wi-Fi oficial da loja.'
                    : 'Conecte este dispositivo ao Wi-Fi da loja para liberar o Totem.'}
                </p>
              </div>
            </div>
          </div>

          {/* COLUNA DIREITA: Terminal Interativo (Bloqueio Wi-Fi / CPF / Confirmação / Comprovante) */}
          <div className="lg:col-span-7 flex flex-col">
            <AnimatePresence mode="wait">
              {verificandoRede ? (
                <motion.div
                  key="verificando-rede"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 bg-white border border-slate-200/90 rounded-3xl p-8 shadow-xs flex flex-col items-center justify-center text-center space-y-3 min-h-[380px]"
                >
                  <Loader2 className="w-8 h-8 text-slate-900 animate-spin" />
                  <p className="text-xs font-black text-slate-700">
                    Verificando conexão com o Wi-Fi da loja...
                  </p>
                </motion.div>
              ) : !redeAutorizada ? (
                /* TELA DE BLOQUEIO FORA DO WI-FI DA LOJA */
                <motion.div
                  key="bloqueio-wifi"
                  initial={{ scale: 0.97, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 bg-white border-2 border-red-200 rounded-3xl p-6 sm:p-8 shadow-xs flex flex-col items-center justify-center text-center space-y-5 min-h-[420px]"
                >
                  <div
                    className={`w-16 h-16 rounded-3xl flex items-center justify-center border shadow-xs ${
                      redeMotivo === 'not_configured'
                        ? 'bg-amber-50 border-amber-200 text-amber-600'
                        : 'bg-red-50 border-red-200 text-red-600'
                    }`}
                  >
                    {redeMotivo === 'not_configured' ? (
                      <ShieldAlert className="w-8 h-8" />
                    ) : (
                      <WifiOff className="w-8 h-8" />
                    )}
                  </div>

                  <div className="space-y-2 max-w-md">
                    <span
                      className={`inline-block px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                        redeMotivo === 'not_configured'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {redeMotivo === 'not_configured'
                        ? 'Configuração Inicial Pendente'
                        : 'Rede Wi-Fi Não Autorizada'}
                    </span>

                    <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                      {redeMotivo === 'not_configured'
                        ? 'Vincule o Wi-Fi Oficial da Pizzaria'
                        : 'Totem Bloqueado Nesta Rede'}
                    </h2>

                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {redeMensagem ||
                        `Este terminal de ponto funciona exclusivamente conectado ao Wi-Fi autorizado (${redeNome}).`}
                    </p>
                  </div>

                  {redeMotivo !== 'not_configured' && (
                    <div className="rounded-2xl bg-slate-50 border border-slate-200 px-4 py-3 text-xs text-slate-600 max-w-md w-full space-y-1">
                      <p className="font-black text-slate-900">
                        Como liberar o acesso:
                      </p>
                      <p>
                        Desative o 4G/5G ou desconecte de outra rede, conecte o
                        aparelho ao Wi-Fi{' '}
                        <strong className="text-slate-900">{redeNome}</strong> e
                        toque no botão abaixo.
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => void verificarRedeERelogio(true)}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black shadow-md transition-all cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Verificar Conexão Wi-Fi Novamente</span>
                  </button>
                </motion.div>
              ) : comprovante ? (
                <motion.div
                  key="comprovante"
                  initial={{ scale: 0.96, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 bg-white border-2 border-emerald-500/80 rounded-3xl p-6 sm:p-8 shadow-md flex flex-col justify-between text-center space-y-6 relative overflow-hidden"
                >
                  {/* Barra animada de 5s para auto-reset */}
                  <motion.div
                    initial={{ scaleX: 1 }}
                    animate={{ scaleX: 0 }}
                    transition={{ duration: 5, ease: 'linear' }}
                    style={{ transformOrigin: 'left' }}
                    className="absolute top-0 left-0 right-0 h-1.5 bg-emerald-500"
                  />

                  <div className="space-y-3 pt-2">
                    <div className="w-16 h-16 rounded-3xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto shadow-xs">
                      <CheckCircle2 className="w-9 h-9 stroke-[2.3]" />
                    </div>

                    <div className="space-y-1">
                      <span className="inline-block px-3 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase tracking-widest">
                        Ponto Registrado com Sucesso
                      </span>
                      <h2 className="text-xl sm:text-2xl font-black text-slate-900 pt-1">
                        {comprovante.colaborador.nome}
                      </h2>
                      <p className="text-xs font-medium text-slate-500">
                        {comprovante.colaborador.cargo} •{' '}
                        <strong className="text-slate-700">
                          {comprovante.colaborador.departamento_nome}
                        </strong>
                      </p>
                    </div>
                  </div>

                  {/* Card do Comprovante */}
                  <div className="rounded-2xl bg-slate-50 border border-slate-200/90 p-5 max-w-sm w-full mx-auto space-y-2">
                    <span
                      className={`inline-block px-3 py-1 rounded-full border text-[11px] font-black ${
                        TIPO_BATIDA_BADGE[comprovante.batida.tipo]
                      }`}
                    >
                      {TIPO_BATIDA_LABELS[comprovante.batida.tipo]}
                    </span>

                    <div className="text-4xl font-black font-mono text-slate-900 tabular-nums">
                      {comprovante.batida.hora_completa}
                    </div>

                    <p className="text-[11px] font-bold text-slate-400">
                      Data de referência:{' '}
                      {formatDateBr(comprovante.batida.data_referencia)}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <p className="text-[11px] font-medium text-slate-400">
                      Liberando a tela automaticamente para o próximo colaborador...
                    </p>

                    <button
                      type="button"
                      onClick={resetFluxo}
                      className="w-full sm:w-auto px-8 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black shadow-sm transition-all cursor-pointer"
                    >
                      Concluir e Liberar Agora
                    </button>
                  </div>
                </motion.div>
              ) : identificado ? (
                /* TELA 2: CONFIRMAÇÃO DO COLABORADOR IDENTIFICADO */
                <motion.div
                  key="confirmacao"
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs flex flex-col justify-between space-y-6"
                >
                  {/* Perfil Identificado */}
                  <div className="flex items-start sm:items-center justify-between gap-3 pb-5 border-b border-slate-100 flex-wrap">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-slate-900 text-white font-black text-base flex items-center justify-center shrink-0 shadow-sm">
                        {identificado.colaborador.avatar}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600">
                            Colaborador Identificado
                          </span>
                          {isIdentificadoDiarista && (
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-amber-100 text-amber-800 border border-amber-200">
                              Diarista
                            </span>
                          )}
                        </div>
                        <h2 className="text-lg sm:text-xl font-black text-slate-900 truncate">
                          {identificado.colaborador.nome}
                        </h2>
                        <p className="text-xs font-medium text-slate-500 truncate">
                          {identificado.colaborador.cargo} •{' '}
                          <strong className="text-slate-700">
                            {identificado.colaborador.departamento_nome}
                          </strong>
                        </p>
                      </div>
                    </div>

                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-black border shrink-0 ${
                        STATUS_DIA_META[identificado.resumo_dia.status_dia]
                          ?.badgeClass
                      }`}
                    >
                      {
                        STATUS_DIA_META[identificado.resumo_dia.status_dia]
                          ?.label
                      }
                    </span>
                  </div>

                  {exigeFotoEntrada ? (
                    <DiaristaContratoStep
                      key={identificado.colaborador.id}
                      exigeContrato={exigeContratoDiarista}
                      colaborador={identificado.colaborador}
                      serverTime={serverTime}
                      tipoEscolhido={tipoEscolhido}
                      busy={busy}
                      onCancel={resetFluxo}
                      onConfirmarBatida={() =>
                        handleConfirmarBatida(
                          exigeContratoDiarista
                            ? 'Termo de Diarista aceito + foto no Totem'
                            : 'Foto de entrada no Totem'
                        )
                      }
                    />
                  ) : (
                    <>
                      {/* Resumo das Batidas Já Registradas Hoje */}
                      <div className="rounded-2xl bg-slate-50/90 border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400">
                            Marcações de Hoje (
                            {identificado.resumo_dia.batidas.length})
                          </span>
                          {identificado.resumo_dia.batidas.length === 0 ? (
                            <span className="text-xs font-bold text-slate-500">
                              Nenhuma batida registrada hoje ainda
                            </span>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {identificado.resumo_dia.batidas.map((b) => (
                                <span
                                  key={b.id}
                                  className={`px-2 py-0.5 rounded-lg border text-[11px] font-black font-mono ${
                                    TIPO_BATIDA_BADGE[b.tipo]
                                  }`}
                                >
                                  {TIPO_BATIDA_SHORT[b.tipo]} {b.hora}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="sm:text-right shrink-0">
                          <span className="block text-[10px] font-black uppercase tracking-wider text-emerald-600">
                            Trabalhado Hoje
                          </span>
                          <strong className="text-lg font-black font-mono text-emerald-800 tabular-nums">
                            {identificado.resumo_dia.horas_trabalhadas_fmt}
                          </strong>
                        </div>
                      </div>

                      {/* Seleção Visual dos 4 Turnos */}
                      <div className="space-y-2">
                        <span className="block text-[11px] font-black uppercase tracking-wider text-slate-500">
                          Confirme ou altere o tipo da batida
                        </span>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          {TIPOS_ORDER.map(({ tipo, icon: Icon }) => {
                            const selected = tipoEscolhido === tipo;
                            const suggested =
                              identificado.resumo_dia.proxima_batida === tipo;

                            return (
                              <button
                                key={tipo}
                                type="button"
                                onClick={() => setTipoEscolhido(tipo)}
                                className={`flex flex-col items-start p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                                  selected
                                    ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                                }`}
                              >
                                <div className="flex items-center justify-between w-full">
                                  <Icon
                                    className={`w-4 h-4 ${
                                      selected
                                        ? 'text-emerald-400'
                                        : 'text-slate-500'
                                    }`}
                                  />
                                  {suggested && (
                                    <span
                                      className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${
                                        selected
                                          ? 'bg-emerald-500/20 text-emerald-300'
                                          : 'bg-emerald-100 text-emerald-700'
                                      }`}
                                    >
                                      Próx.
                                    </span>
                                  )}
                                </div>

                                <span className="text-xs font-black mt-2.5 leading-tight">
                                  {TIPO_BATIDA_LABELS[tipo]}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Ações Finais */}
                      <div className="grid grid-cols-3 gap-3 pt-2">
                        <button
                          type="button"
                          onClick={resetFluxo}
                          className="py-4 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-black text-slate-700 transition-colors cursor-pointer"
                        >
                          Cancelar
                        </button>

                        <motion.button
                          whileTap={{ scale: 0.985 }}
                          type="button"
                          disabled={busy}
                          onClick={() => void handleConfirmarBatida()}
                          className="col-span-2 py-4 px-5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-60 text-white text-sm font-black shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2.5 transition-all cursor-pointer"
                        >
                          <Fingerprint className="w-5 h-5 shrink-0" />
                          <span className="truncate">
                            {busy
                              ? 'Registrando...'
                              : `Confirmar ${TIPO_BATIDA_LABELS[tipoEscolhido]}`}
                          </span>
                        </motion.button>
                      </div>
                    </>
                  )}
                </motion.div>
              ) : (
                /* TELA 1: ENTRADA DIRETA POR CPF */
                <motion.div
                  key="entrada"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-7 shadow-xs flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-4 my-auto">
                    {/* Visor Moderno do CPF */}
                    <div className="h-15 rounded-2xl bg-slate-50 border border-slate-200/90 px-4 flex items-center justify-between gap-3">
                      {cpf.length === 0 ? (
                        <span className="w-full text-center text-xs font-bold text-slate-400">
                          Digite os 11 números do seu CPF
                        </span>
                      ) : (
                        <>
                          <span className="w-12" />
                          <span className="text-xl sm:text-2xl font-black font-mono tracking-wider text-slate-900 tabular-nums">
                            {formatCpf(cpf)}
                          </span>
                          <span
                            className={`w-12 text-right text-[10px] font-black font-mono px-2 py-0.5 rounded-lg ${
                              cpf.length === 11
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-slate-200/80 text-slate-600'
                            }`}
                          >
                            {cpf.length}/11
                          </span>
                        </>
                      )}
                    </div>

                    {/* Teclado Touch Light Mode */}
                    <div className="grid grid-cols-3 gap-2.5">
                      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(
                        (n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => handleDigit(n)}
                            className="h-13 sm:h-15 rounded-2xl bg-slate-50 hover:bg-slate-100 active:bg-slate-900 active:text-white border border-slate-200/90 text-xl sm:text-2xl font-black font-mono text-slate-900 shadow-2xs transition-all cursor-pointer"
                          >
                            {n}
                          </button>
                        )
                      )}

                      <button
                        type="button"
                        onClick={() => setCpf('')}
                        className="h-13 sm:h-15 rounded-2xl bg-white hover:bg-red-50 hover:text-red-600 hover:border-red-200 border border-slate-200 text-xs font-black text-slate-500 transition-all cursor-pointer"
                      >
                        Limpar
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDigit('0')}
                        className="h-13 sm:h-15 rounded-2xl bg-slate-50 hover:bg-slate-100 active:bg-slate-900 active:text-white border border-slate-200/90 text-xl sm:text-2xl font-black font-mono text-slate-900 shadow-2xs transition-all cursor-pointer"
                      >
                        0
                      </button>

                      <button
                        type="button"
                        onClick={() => setCpf((c) => c.slice(0, -1))}
                        className="h-13 sm:h-15 rounded-2xl bg-white hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 transition-all cursor-pointer"
                        aria-label="Apagar dígito"
                      >
                        <Delete className="w-5 h-5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={cpf.length !== 11 || busy}
                      onClick={handleIdentificarCpf}
                      className="w-full py-4 rounded-2xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white font-black text-sm shadow-md flex items-center justify-center gap-2.5 transition-all cursor-pointer"
                    >
                      <Fingerprint
                        className={`w-5 h-5 ${
                          cpf.length === 11
                            ? 'text-emerald-400'
                            : 'text-slate-400'
                        }`}
                      />
                      <span>
                        {busy ? 'Identificando...' : 'Identificar Colaborador'}
                      </span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>
    </div>
  );
}
