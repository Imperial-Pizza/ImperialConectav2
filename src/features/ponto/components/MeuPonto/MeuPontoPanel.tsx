'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import {
  Clock,
  Coffee,
  CreditCard,
  Eye,
  EyeOff,
  Fingerprint,
  LogIn,
  LogOut,
  Play,
  QrCode,
  UserCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useLiveClock } from '../../hooks/useLiveClock';
import {
  ORIGEM_BATIDA_LABELS,
  STATUS_DIA_META,
  TIPO_BATIDA_BADGE,
  TIPO_BATIDA_LABELS,
  formatCpf,
  formatSecondsToHoursMinutes,
  maskCpfPrivacy,
} from '../../utils/pontoFormatters';
import type { MeuHojeData, TipoBatida } from '../../types';

interface MeuPontoPanelProps {
  meuHoje: MeuHojeData | null;
  loading: boolean;
  punching: boolean;
  onRegistrarBatida: (tipo?: TipoBatida, observacao?: string) => Promise<void>;
}

const TIPOS_ORDER: TipoBatida[] = [
  'entrada',
  'saida_intervalo',
  'volta_intervalo',
  'saida',
];

export function MeuPontoPanel({
  meuHoje,
  loading,
  punching,
  onRegistrarBatida,
}: MeuPontoPanelProps) {
  const { timeStr, dateFullStr, nowMs } = useLiveClock(meuHoje?.servidor_agora);
  const [tipoSelecionado, setTipoSelecionado] = useState<TipoBatida>('entrada');
  const [observacao, setObservacao] = useState('');
  const [showPin, setShowPin] = useState(false);

  const resumo = meuHoje?.resumo_dia;
  const colab = meuHoje?.colaborador;

  useEffect(() => {
    if (resumo?.proxima_batida) {
      setTipoSelecionado(resumo.proxima_batida);
    }
  }, [resumo?.proxima_batida]);

  // Calcula horas trabalhadas em tempo real caso o turno esteja aberto
  const liveWorkedSeconds = (() => {
    if (!resumo) return 0;
    if (!resumo.turno_aberto_desde || !meuHoje?.servidor_agora) {
      return resumo.segundos_trabalhados;
    }
    const serverSnapshotMs = Date.parse(
      meuHoje.servidor_agora.replace(' ', 'T') + '-03:00'
    );
    if (Number.isNaN(serverSnapshotMs)) return resumo.segundos_trabalhados;
    const extraSec = Math.max(0, Math.floor((nowMs - serverSnapshotMs) / 1000));
    return resumo.segundos_trabalhados + extraSec;
  })();

  const statusMeta =
    STATUS_DIA_META[resumo?.status_dia ?? 'sem_registro'] ??
    STATUS_DIA_META.sem_registro;

  const handlePunch = async () => {
    try {
      await onRegistrarBatida(tipoSelecionado, observacao);
      setObservacao('');
      toast.success(
        `${TIPO_BATIDA_LABELS[tipoSelecionado]} registrada com sucesso!`
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Falha ao registrar batida.'
      );
    }
  };

  if (loading && !meuHoje) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-8 animate-pulse space-y-6">
        <div className="h-8 w-56 bg-slate-100 rounded-xl" />
        <div className="h-44 bg-slate-100 rounded-2xl" />
        <div className="h-32 bg-slate-100 rounded-2xl" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Cabeçalho */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black border ${statusMeta.badgeClass}`}
            >
              <span className={`w-2 h-2 rounded-full ${statusMeta.dotClass}`} />
              {statusMeta.label}
            </span>
            {colab?.departamento_nome && (
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                {colab.departamento_nome}
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-2">
            {colab ? `Olá, ${colab.nome.split(' ')[0]}!` : 'Registro de Ponto'}
          </h1>
          <p className="text-xs text-slate-500 capitalize">{dateFullStr}</p>
        </div>
      </div>

      {/* Grid Principal: Relógio + Ação de Bater Ponto | Credencial PIN & QR */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Card Relógio e Botão de Batida */}
        <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Horário Oficial Imperial
              </span>
              <div className="text-4xl sm:text-5xl font-black tracking-tight text-slate-900 tabular-nums mt-1">
                {timeStr}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:w-64">
              <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/70 p-3">
                <div className="flex items-center gap-1.5 text-[10px] font-black uppercase text-emerald-700">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Trabalhado</span>
                </div>
                <div className="text-lg font-black text-emerald-950 mt-0.5 tabular-nums">
                  {formatSecondsToHoursMinutes(liveWorkedSeconds)}
                </div>
              </div>

              <div className="rounded-2xl bg-amber-50/70 border border-amber-200/70 p-3">
                <div className="flex items-center gap-1.5 text-[10px] font-black uppercase text-amber-700">
                  <Coffee className="w-3.5 h-3.5" />
                  <span>Intervalo</span>
                </div>
                <div className="text-lg font-black text-amber-950 mt-0.5 tabular-nums">
                  {resumo?.intervalo_fmt ?? '00h 00m'}
                </div>
              </div>
            </div>
          </div>

          {!meuHoje?.vinculado ? (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-5 text-xs text-amber-800 space-y-1">
              <p className="font-black text-sm">
                Conta não vinculada a um colaborador
              </p>
              <p>
                Seu usuário de login ainda não está associado a um registro em
                Colaboradores na API KodyVera Auth. Cadastre ou vincule o
                colaborador no módulo Departamentos para habilitar a batida.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-2">
                  Tipo de Registro (Sugerido:{' '}
                  {TIPO_BATIDA_LABELS[resumo?.proxima_batida ?? 'entrada']})
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {TIPOS_ORDER.map((tipo) => {
                    const selected = tipoSelecionado === tipo;
                    const suggested = resumo?.proxima_batida === tipo;
                    const Icon =
                      tipo === 'entrada'
                        ? LogIn
                        : tipo === 'saida_intervalo'
                        ? Coffee
                        : tipo === 'volta_intervalo'
                        ? Play
                        : LogOut;

                    return (
                      <button
                        key={tipo}
                        type="button"
                        onClick={() => setTipoSelecionado(tipo)}
                        className={`flex flex-col items-start p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                          selected
                            ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <Icon
                            className={`w-4 h-4 ${
                              selected ? 'text-emerald-400' : 'text-slate-500'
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
                        <span className="text-xs font-black mt-2 leading-tight">
                          {TIPO_BATIDA_LABELS[tipo]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <input
                  type="text"
                  value={observacao}
                  onChange={(e) => setObservacao(e.target.value)}
                  placeholder="Observação opcional (ex: turno extra, evento especial)..."
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50/60 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <motion.button
                whileTap={{ scale: 0.985 }}
                type="button"
                disabled={punching}
                onClick={handlePunch}
                className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-60 text-white font-black text-sm sm:text-base shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-3 transition-all cursor-pointer"
              >
                <Fingerprint className="w-6 h-6" />
                <span>
                  {punching
                    ? 'Registrando batida...'
                    : `Confirmar ${TIPO_BATIDA_LABELS[tipoSelecionado]}`}
                </span>
              </motion.button>
            </div>
          )}
        </div>

        {/* Card Meu CPF & QR Code para o Tablet da Loja */}
        <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-black text-slate-900">
              <QrCode className="w-4 h-4 text-teal-600" />
              <span>Meu Acesso no Tablet da Loja</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Use seu QR Code ou digite seu CPF para bater o ponto sem login no
              totem da loja.
            </p>
          </div>

          {colab?.credencial ? (
            <div className="flex flex-col items-center space-y-4 py-2">
              <div className="p-3.5 bg-white rounded-2xl border-2 border-slate-200 shadow-xs">
                <QRCodeSVG
                  value={colab.credencial.qr_token}
                  size={136}
                  level="M"
                />
              </div>

              <div className="w-full rounded-2xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-slate-500 shrink-0" />
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-400">
                      Meu CPF (Totem)
                    </div>
                    {colab.cpf ? (
                      <div className="text-sm font-black font-mono tracking-wider text-slate-900 tabular-nums">
                        {showPin ? formatCpf(colab.cpf) : maskCpfPrivacy(colab.cpf)}
                      </div>
                    ) : (
                      <div className="text-xs font-bold text-amber-600">
                        CPF não cadastrado
                      </div>
                    )}
                  </div>
                </div>
                {colab.cpf && (
                  <button
                    type="button"
                    onClick={() => setShowPin((s) => !s)}
                    className="p-2 rounded-xl hover:bg-slate-200/70 text-slate-600 transition-colors cursor-pointer"
                    title={showPin ? 'Ocultar CPF' : 'Mostrar CPF'}
                  >
                    {showPin ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-400 text-center py-8">
              Credencial disponível após vínculo de colaborador.
            </div>
          )}

          <div className="text-[11px] text-slate-400 text-center">
            Matrícula: <strong className="text-slate-600">{colab?.matricula || 'Automática'}</strong>
          </div>
        </div>
      </div>

      {/* Linha do Tempo das Batidas de Hoje */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-emerald-600" />
            <h2 className="text-sm font-black text-slate-900">
              Minhas Batidas de Hoje ({resumo?.batidas.length ?? 0})
            </h2>
          </div>
        </div>

        {!resumo || resumo.batidas.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
            Nenhuma batida registrada hoje até o momento.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {resumo.batidas.map((b) => (
              <div
                key={b.id}
                className="rounded-2xl border border-slate-200/90 bg-slate-50/50 p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                      TIPO_BATIDA_BADGE[b.tipo]
                    }`}
                  >
                    {TIPO_BATIDA_LABELS[b.tipo]}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">
                    {ORIGEM_BATIDA_LABELS[b.origem] ?? b.origem}
                  </span>
                </div>
                <div className="text-2xl font-black text-slate-900 tabular-nums">
                  {b.hora_completa}
                </div>
                {b.observacao && (
                  <p className="text-[11px] text-slate-500 truncate" title={b.observacao}>
                    {b.observacao}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
