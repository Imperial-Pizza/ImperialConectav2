'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Delete,
  Fingerprint,
  KeyRound,
  Pizza,
  QrCode,
  Sparkles,
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { pontoApi } from '../../apis/pontoApi';
import { useLiveClock } from '../../hooks/useLiveClock';
import {
  STATUS_DIA_META,
  TIPO_BATIDA_LABELS,
} from '../../utils/pontoFormatters';
import type {
  RegistroBatidaResult,
  TipoBatida,
  TotemIdentificacaoData,
} from '../../types';

type TotemMode = 'pin' | 'qr';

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

  // Auto-reset do comprovante após 5 segundos para o próximo funcionário da fila
  useEffect(() => {
    if (!comprovante) return;
    const t = window.setTimeout(() => {
      setComprovante(null);
      setIdentificado(null);
      setPin('');
      setQrInput('');
    }, 5000);
    return () => window.clearTimeout(t);
  }, [comprovante]);

  const handleIdentificarQr = useCallback(async (tokenRaw: string) => {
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
  }, [busy]);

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
          'Câmera não disponível neste navegador. Use um leitor QR USB ou o PIN numérico.'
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
            'Leitura automática via câmera requer Chrome/Edge/Android. Você pode usar leitor USB abaixo ou o PIN.'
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
          'Permissão de câmera não concedida. Autorize a câmera no navegador ou utilize o leitor USB / Teclado PIN.'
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

  const handleIdentificarPin = async () => {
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
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-between p-4 sm:p-8 select-none">
      <Toaster position="top-center" />

      {/* Top Bar */}
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-red-600 to-amber-500 flex items-center justify-center shadow-lg shadow-red-600/30">
            <Pizza className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-black text-base tracking-wider">
                IMPERIAL PIZZA
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-black">
                TOTEM DE PONTO
              </span>
            </div>
            <p className="text-xs text-slate-400 capitalize">{dateFullStr}</p>
          </div>
        </div>

        <Link
          href="/ponto"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-300 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Painel Web</span>
        </Link>
      </header>

      {/* Conteúdo Central */}
      <main className="max-w-xl w-full mx-auto my-6 space-y-6">
        {/* Relógio Gigante */}
        <div className="text-center space-y-1">
          <div className="text-5xl sm:text-7xl font-black tracking-tight tabular-nums text-white">
            {timeStr}
          </div>
          <p className="text-xs font-bold text-slate-400">
            Digite seu PIN ou aproxime seu Crachá QR Code
          </p>
        </div>

        <AnimatePresence mode="wait">
          {/* TELA 3: COMPROVANTE DE SUCESSO */}
          {comprovante ? (
            <motion.div
              key="comprovante"
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-emerald-950/90 border-2 border-emerald-500 rounded-3xl p-8 text-center space-y-5 shadow-2xl"
            >
              <div className="w-16 h-16 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center mx-auto shadow-lg">
                <CheckCircle2 className="w-10 h-10 stroke-[2.5]" />
              </div>

              <div className="space-y-1">
                <span className="text-xs font-black uppercase tracking-widest text-emerald-300">
                  Ponto Registrado com Sucesso!
                </span>
                <h2 className="text-2xl font-black text-white">
                  {comprovante.colaborador.nome}
                </h2>
                <p className="text-xs text-emerald-200/80">
                  {comprovante.colaborador.cargo} •{' '}
                  {comprovante.colaborador.departamento_nome}
                </p>
              </div>

              <div className="rounded-2xl bg-slate-950/60 border border-emerald-500/30 p-4 inline-block min-w-56">
                <div className="text-xs font-bold text-emerald-300">
                  {TIPO_BATIDA_LABELS[comprovante.batida.tipo]}
                </div>
                <div className="text-3xl font-black text-white tabular-nums mt-0.5">
                  {comprovante.batida.hora_completa}
                </div>
              </div>

              <p className="text-[11px] text-emerald-300/80">
                Retornando automaticamente para o próximo colaborador...
              </p>

              <button
                type="button"
                onClick={() => {
                  setComprovante(null);
                  setIdentificado(null);
                  setPin('');
                  setQrInput('');
                }}
                className="px-6 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-black text-white cursor-pointer"
              >
                Concluir Agora
              </button>
            </motion.div>
          ) : identificado ? (
            /* TELA 2: CONFIRMAÇÃO DO COLABORADOR IDENTIFICADO */
            <motion.div
              key="confirmacao"
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl"
            >
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-slate-950 font-black text-lg flex items-center justify-center shrink-0">
                  {identificado.colaborador.avatar}
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">
                    Colaborador Identificado
                  </span>
                  <h2 className="text-xl font-black text-white truncate">
                    {identificado.colaborador.nome}
                  </h2>
                  <p className="text-xs text-slate-400">
                    {identificado.colaborador.cargo} •{' '}
                    {identificado.colaborador.departamento_nome}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-slate-950/70 border border-slate-800 p-4 text-xs">
                <div>
                  <span className="text-slate-400 block">Status Atual</span>
                  <strong className="text-white font-black">
                    {
                      STATUS_DIA_META[identificado.resumo_dia.status_dia]
                        ?.label
                    }
                  </strong>
                </div>
                <div className="text-right">
                  <span className="text-slate-400 block">Trabalhado Hoje</span>
                  <strong className="text-emerald-400 font-black tabular-nums">
                    {identificado.resumo_dia.horas_trabalhadas_fmt}
                  </strong>
                </div>
              </div>

              <div>
                <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">
                  Selecione ou confirme a batida
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      'entrada',
                      'saida_intervalo',
                      'volta_intervalo',
                      'saida',
                    ] as TipoBatida[]
                  ).map((t) => {
                    const active = tipoEscolhido === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTipoEscolhido(t)}
                        className={`p-3.5 rounded-2xl border text-left font-black text-xs transition-all cursor-pointer ${
                          active
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-lg shadow-emerald-500/20'
                            : 'bg-slate-950/60 text-slate-300 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        {TIPO_BATIDA_LABELS[t]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIdentificado(null);
                    setPin('');
                    setQrInput('');
                  }}
                  className="py-4 rounded-2xl border border-slate-700 hover:bg-slate-800 text-xs font-black text-slate-300 cursor-pointer"
                >
                  Voltar
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleConfirmarBatida}
                  className="col-span-2 py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-sm font-black shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Fingerprint className="w-5 h-5" />
                  <span>
                    {busy
                      ? 'Registrando...'
                      : `Bater ${TIPO_BATIDA_LABELS[tipoEscolhido]}`}
                  </span>
                </button>
              </div>
            </motion.div>
          ) : (
            /* TELA 1: ENTRADA POR PIN OU QR CODE */
            <motion.div
              key="entrada"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-6"
            >
              {/* Seletor PIN vs QR Code */}
              <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-950 rounded-2xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => setMode('pin')}
                  className={`py-3 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    mode === 'pin'
                      ? 'bg-white text-slate-950 shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <KeyRound className="w-4 h-4" />
                  <span>PIN Numérico</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMode('qr')}
                  className={`py-3 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    mode === 'qr'
                      ? 'bg-white text-slate-950 shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <QrCode className="w-4 h-4" />
                  <span>Crachá QR Code</span>
                </button>
              </div>

              {mode === 'pin' ? (
                <div className="space-y-4">
                  {/* Visor do PIN */}
                  <div className="h-16 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center gap-3">
                    {pin.length === 0 ? (
                      <span className="text-xs font-bold text-slate-500">
                        Digite seu PIN de 4 a 6 dígitos
                      </span>
                    ) : (
                      Array.from({ length: pin.length }).map((_, i) => (
                        <span
                          key={i}
                          className="w-4 h-4 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50"
                        />
                      ))
                    )}
                  </div>

                  {/* Teclado Touch */}
                  <div className="grid grid-cols-3 gap-2.5">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => handleDigit(n)}
                        className="h-14 sm:h-16 rounded-2xl bg-slate-800/90 hover:bg-slate-700 active:scale-95 text-2xl font-black text-white transition-all cursor-pointer"
                      >
                        {n}
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={() => setPin('')}
                      className="h-14 sm:h-16 rounded-2xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-black text-slate-400 cursor-pointer"
                    >
                      Limpar
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDigit('0')}
                      className="h-14 sm:h-16 rounded-2xl bg-slate-800/90 hover:bg-slate-700 active:scale-95 text-2xl font-black text-white transition-all cursor-pointer"
                    >
                      0
                    </button>

                    <button
                      type="button"
                      onClick={() => setPin((p) => p.slice(0, -1))}
                      className="h-14 sm:h-16 rounded-2xl bg-slate-950 hover:bg-slate-800 border border-slate-800 flex items-center justify-center text-slate-300 cursor-pointer"
                      aria-label="Apagar dígito"
                    >
                      <Delete className="w-5 h-5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={pin.length < 4 || busy}
                    onClick={handleIdentificarPin}
                    className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-40 text-slate-950 font-black text-sm shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Fingerprint className="w-5 h-5" />
                    <span>{busy ? 'Verificando...' : 'Continuar'}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Área da Câmera */}
                  <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 aspect-video flex items-center justify-center">
                    <video
                      ref={videoRef}
                      muted
                      playsInline
                      className="w-full h-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-6 border-2 border-emerald-400/60 rounded-2xl" />
                    {(!cameraSupported || cameraError) && (
                      <div className="absolute inset-0 bg-slate-950/90 p-6 flex flex-col items-center justify-center text-center space-y-2">
                        <Camera className="w-8 h-8 text-slate-500" />
                        <p className="text-xs text-slate-300 max-w-xs">
                          {cameraError}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Entrada compatível com Leitor QR USB (Keyboard Wedge) */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleIdentificarQr(qrInput);
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={qrInput}
                      onChange={(e) => setQrInput(e.target.value)}
                      placeholder="Leitor USB ou código do crachá (IMP-QR-...)"
                      className="flex-1 px-4 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!qrInput.trim() || busy}
                      className="px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 text-xs font-black cursor-pointer"
                    >
                      Validar
                    </button>
                  </form>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="text-center text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
        <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
        <span>Imperial Pizza • Totem Integrado ao KodyVera Auth & RH</span>
      </footer>
    </div>
  );
}
