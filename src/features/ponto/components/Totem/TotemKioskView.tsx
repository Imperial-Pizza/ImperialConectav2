'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Camera,
  CheckCircle2,
  Clock,
  Coffee,
  Delete,
  Fingerprint,
  KeyRound,
  LogIn,
  LogOut,
  Play,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { pontoApi } from '../../apis/pontoApi';
import { useLiveClock } from '../../hooks/useLiveClock';
import {
  STATUS_DIA_META,
  TIPO_BATIDA_BADGE,
  TIPO_BATIDA_LABELS,
  TIPO_BATIDA_SHORT,
  formatDateBr,
} from '../../utils/pontoFormatters';
import type {
  RegistroBatidaResult,
  TipoBatida,
  TotemIdentificacaoData,
} from '../../types';

type TotemMode = 'pin' | 'qr';

const TIPOS_ORDER: { tipo: TipoBatida; icon: LucideIcon }[] = [
  { tipo: 'entrada', icon: LogIn },
  { tipo: 'saida_intervalo', icon: Coffee },
  { tipo: 'volta_intervalo', icon: Play },
  { tipo: 'saida', icon: LogOut },
];

export default function TotemKioskView() {
  const [serverTime, setServerTime] = useState<string | null>(null);
  const { timeStr, dateFullStr } = useLiveClock(serverTime);

  const [mode, setMode] = useState<TotemMode>('pin');
  const [pin, setPin] = useState('');
  const [qrInput, setQrInput] = useState('');
  const [busy, setBusy] = useState(false);

  // Etapa de confirmação e comprovante
  const [identificado, setIdentificado] =
    useState<TotemIdentificacaoData | null>(null);
  const [tipoEscolhido, setTipoEscolhido] = useState<TipoBatida>('entrada');
  const [comprovante, setComprovante] = useState<RegistroBatidaResult | null>(
    null
  );

  // Câmera QR Scanner (BarcodeDetector nativo em Chrome/Edge/Android)
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraSupported, setCameraSupported] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);

  useEffect(() => {
    pontoApi
      .totemClock()
      .then((res) => setServerTime(res.servidor_agora))
      .catch(() => {});
  }, []);

  const resetFluxo = useCallback(() => {
    setComprovante(null);
    setIdentificado(null);
    setPin('');
    setQrInput('');
  }, []);

  // Auto-reset do comprovante após 5 segundos para o próximo funcionário da fila
  useEffect(() => {
    if (!comprovante) return;
    const t = window.setTimeout(() => {
      resetFluxo();
    }, 5000);
    return () => window.clearTimeout(t);
  }, [comprovante, resetFluxo]);

  const handleIdentificarQr = useCallback(
    async (tokenRaw: string) => {
      const clean = tokenRaw.trim();
      if (!clean || busy) return;
      setBusy(true);
      try {
        const res = await pontoApi.totemIdentificar({ qr_token: clean });
        setIdentificado(res);
        setTipoEscolhido(res.resumo_dia.proxima_batida);
        setServerTime(res.servidor_agora);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'QR Code inválido.');
      } finally {
        setBusy(false);
      }
    },
    [busy]
  );

  const handleIdentificarPin = useCallback(async () => {
    if (pin.length < 4 || busy) return;
    setBusy(true);
    try {
      const res = await pontoApi.totemIdentificar({ pin });
      setIdentificado(res);
      setTipoEscolhido(res.resumo_dia.proxima_batida);
      setServerTime(res.servidor_agora);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'PIN não encontrado.');
      setPin('');
    } finally {
      setBusy(false);
    }
  }, [pin, busy]);

  // Suporte a teclado numérico físico quando na aba PIN
  useEffect(() => {
    if (mode !== 'pin' || identificado || comprovante) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        setPin((prev) => (prev.length < 6 ? prev + e.key : prev));
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setPin((prev) => prev.slice(0, -1));
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setPin('');
      } else if (e.key === 'Enter' && pin.length >= 4) {
        e.preventDefault();
        void handleIdentificarPin();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, identificado, comprovante, pin.length, handleIdentificarPin]);

  // Scanner de câmera em tempo real quando na aba QR
  useEffect(() => {
    if (mode !== 'qr' || identificado || comprovante) return;

    let active = true;
    let stream: MediaStream | null = null;
    let intervalId: number | null = null;

    const startCamera = async () => {
      setCameraError(null);
      const BarcodeDetectorCtor = (
        window as unknown as {
          BarcodeDetector?: new (opts: { formats: string[] }) => {
            detect: (
              el: HTMLVideoElement
            ) => Promise<Array<{ rawValue?: string }>>;
          };
        }
      ).BarcodeDetector;

      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraSupported(false);
        setCameraError(
          'Câmera não disponível neste dispositivo. Use o leitor QR USB abaixo ou o PIN numérico.'
        );
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });

        if (!active) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }

        if (!BarcodeDetectorCtor) {
          setCameraSupported(false);
          setCameraError(
            'Leitura automática via câmera requer Chrome, Edge ou Android. Utilize o leitor USB abaixo ou o PIN numérico.'
          );
          return;
        }

        const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
        intervalId = window.setInterval(async () => {
          if (!active || !videoRef.current || videoRef.current.readyState < 2) {
            return;
          }
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0 && codes[0].rawValue) {
              const found = codes[0].rawValue;
              if (intervalId) window.clearInterval(intervalId);
              await handleIdentificarQr(found);
            }
          } catch {
            // Ignora frame inválido
          }
        }, 450);
      } catch {
        setCameraError(
          'Permissão de câmera não concedida. Autorize o acesso no navegador ou utilize o leitor USB / PIN numérico.'
        );
      }
    };

    startCamera();

    return () => {
      active = false;
      if (intervalId) window.clearInterval(intervalId);
      if (stream) {
        stream.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, [mode, identificado, comprovante, handleIdentificarQr]);

  const handleDigit = (d: string) => {
    if (pin.length >= 6) return;
    setPin((prev) => prev + d);
  };

  const handleConfirmarBatida = async () => {
    if (!identificado || busy) return;
    setBusy(true);
    try {
      const payload =
        identificado.metodo === 'totem_qr'
          ? {
              qr_token: identificado.colaborador.credencial?.qr_token,
              tipo: tipoEscolhido,
            }
          : {
              pin,
              tipo: tipoEscolhido,
            };

      const res = await pontoApi.totemBater(payload);
      setComprovante(res);
      setServerTime(res.servidor_agora);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Falha ao confirmar batida.'
      );
    } finally {
      setBusy(false);
    }
  };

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
                      desc: 'Digite seu PIN individual ou aproxime o Crachá QR Code.',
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

            {/* Aviso de Segurança / Integração */}
            <div className="hidden lg:flex items-center gap-3 rounded-2xl bg-slate-900 text-white p-4 shadow-sm">
              <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-black">
                  Integrado ao KodyVera Auth & RH
                </p>
                <p className="text-[11px] text-slate-300 leading-snug">
                  Esqueceu seu PIN? Consulte na aba &ldquo;Bater Meu Ponto&rdquo; pelo celular.
                </p>
              </div>
            </div>
          </div>

          {/* COLUNA DIREITA: Terminal Interativo (PIN / QR / Confirmação / Comprovante) */}
          <div className="lg:col-span-7 flex flex-col">
            <AnimatePresence mode="wait">
              {/* TELA 3: COMPROVANTE DE SUCESSO */}
              {comprovante ? (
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
                        <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600">
                          Colaborador Identificado
                        </span>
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
                      onClick={handleConfirmarBatida}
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
                </motion.div>
              ) : (
                /* TELA 1: ENTRADA POR PIN OU CRACHÁ QR CODE */
                <motion.div
                  key="entrada"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-7 shadow-xs flex flex-col justify-between space-y-5"
                >
                  {/* Seletor PIN vs QR Code */}
                  <div className="grid grid-cols-2 gap-1.5 p-1.5 bg-slate-100 rounded-2xl border border-slate-200/80">
                    <button
                      type="button"
                      onClick={() => setMode('pin')}
                      className={`py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        mode === 'pin'
                          ? 'bg-slate-900 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <KeyRound
                        className={`w-4 h-4 ${
                          mode === 'pin' ? 'text-amber-400' : 'text-slate-500'
                        }`}
                      />
                      <span>PIN Numérico</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMode('qr')}
                      className={`py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        mode === 'qr'
                          ? 'bg-slate-900 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <QrCode
                        className={`w-4 h-4 ${
                          mode === 'qr' ? 'text-emerald-400' : 'text-slate-500'
                        }`}
                      />
                      <span>Crachá QR Code</span>
                    </button>
                  </div>

                  {mode === 'pin' ? (
                    <div className="space-y-4">
                      {/* Visor Moderno do PIN */}
                      <div className="h-15 rounded-2xl bg-slate-50 border border-slate-200/90 px-4 flex items-center justify-center gap-3">
                        {pin.length === 0 ? (
                          <span className="text-xs font-bold text-slate-400">
                            Digite seu PIN de 4 a 6 dígitos
                          </span>
                        ) : (
                          <div className="flex items-center gap-2.5">
                            {Array.from({ length: Math.max(4, pin.length) }).map(
                              (_, i) => {
                                const filled = i < pin.length;
                                return (
                                  <span
                                    key={i}
                                    className={`w-3.5 h-3.5 rounded-full transition-all ${
                                      filled
                                        ? 'bg-slate-900 scale-110'
                                        : 'bg-slate-200'
                                    }`}
                                  />
                                );
                              }
                            )}
                          </div>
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
                          onClick={() => setPin('')}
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
                          onClick={() => setPin((p) => p.slice(0, -1))}
                          className="h-13 sm:h-15 rounded-2xl bg-white hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 transition-all cursor-pointer"
                          aria-label="Apagar dígito"
                        >
                          <Delete className="w-5 h-5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={pin.length < 4 || busy}
                        onClick={handleIdentificarPin}
                        className="w-full py-4 rounded-2xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white font-black text-sm shadow-md flex items-center justify-center gap-2.5 transition-all cursor-pointer"
                      >
                        <Fingerprint
                          className={`w-5 h-5 ${
                            pin.length >= 4
                              ? 'text-emerald-400'
                              : 'text-slate-400'
                          }`}
                        />
                        <span>
                          {busy ? 'Identificando...' : 'Identificar Colaborador'}
                        </span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Área da Câmera */}
                      <div className="relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 aspect-video flex items-center justify-center">
                        <video
                          ref={videoRef}
                          muted
                          playsInline
                          className="w-full h-full object-cover"
                        />
                        <div className="pointer-events-none absolute inset-6 border-2 border-dashed border-emerald-400/80 rounded-2xl" />

                        {cameraSupported && !cameraError && (
                          <span className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-slate-900/80 backdrop-blur-xs text-[10px] font-black text-emerald-300">
                            Posicione o QR Code do crachá na moldura
                          </span>
                        )}

                        {(!cameraSupported || cameraError) && (
                          <div className="absolute inset-0 bg-slate-50 p-6 flex flex-col items-center justify-center text-center space-y-2.5">
                            <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 shadow-2xs">
                              <Camera className="w-6 h-6" />
                            </div>
                            <p className="text-xs font-medium text-slate-600 max-w-xs leading-relaxed">
                              {cameraError}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Entrada compatível com Leitor QR USB (Keyboard Wedge) */}
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void handleIdentificarQr(qrInput);
                        }}
                        className="flex flex-col sm:flex-row gap-2"
                      >
                        <input
                          type="text"
                          autoFocus
                          value={qrInput}
                          onChange={(e) => setQrInput(e.target.value)}
                          placeholder="Leitor QR USB ou código do crachá (IMP-QR-...)"
                          className="flex-1 px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-900 focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={!qrInput.trim() || busy}
                          className="px-6 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-black transition-all cursor-pointer"
                        >
                          {busy ? 'Validando...' : 'Validar Crachá'}
                        </button>
                      </form>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>
    </div>
  );
}
