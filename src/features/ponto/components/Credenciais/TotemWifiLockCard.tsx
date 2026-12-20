'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Lock,
  LockOpen,
  RefreshCw,
  ShieldAlert,
  Wifi,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { invalidatePublicIpCache, pontoApi } from '../../apis/pontoApi';
import type { TotemRedeAdminData } from '../../types';

export function TotemWifiLockCard() {
  const [dados, setDados] = useState<TotemRedeAdminData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [nomeRede, setNomeRede] = useState('Wi-Fi Imperial Pizza');

  const carregar = useCallback(async (forceIp = false) => {
    setLoading(true);
    try {
      if (forceIp) invalidatePublicIpCache();
      const res = await pontoApi.obterRedeTotem(forceIp);
      setDados(res);
      if (res.config.nome_rede) {
        setNomeRede(res.config.nome_rede);
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Erro ao carregar trava de Wi-Fi do Totem.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void carregar(false);
  }, [carregar]);

  const handleAutorizarWifiAtual = async () => {
    setSaving(true);
    try {
      invalidatePublicIpCache();
      const res = await pontoApi.vincularWifiAtualTotem(nomeRede.trim());
      setDados(res);
      toast.success(
        'Wi-Fi vinculado! O Totem agora só funciona conectado a esta rede.'
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Não foi possível vincular o Wi-Fi atual.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAtivo = async () => {
    if (!dados) return;
    const novoAtivo = !dados.config.ativo;
    setSaving(true);
    try {
      const res = await pontoApi.atualizarConfigRedeTotem({
        ativo: novoAtivo,
        nome_rede: nomeRede.trim() || dados.config.nome_rede,
      });
      setDados(res);
      toast.success(
        novoAtivo
          ? 'Trava de Wi-Fi exclusiva reativada!'
          : 'Trava de Wi-Fi pausada temporariamente.'
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Erro ao alterar status da trava de Wi-Fi.'
      );
    } finally {
      setSaving(false);
    }
  };

  const cfg = dados?.config;
  const isLockedAndConfigured = Boolean(cfg?.ativo && cfg?.configurado);
  const isWaitingFirstBind = Boolean(cfg?.ativo && !cfg?.configurado);

  return (
    <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-3.5">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
              isLockedAndConfigured
                ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                : isWaitingFirstBind
                ? 'bg-amber-50 border-amber-200 text-amber-600'
                : 'bg-slate-100 border-slate-200 text-slate-500'
            }`}
          >
            <Wifi className="w-5 h-5" />
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-black text-slate-900">
                Trava de Wi-Fi Exclusivo do Totem
              </h2>

              {loading ? (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500">
                  Verificando rede...
                </span>
              ) : isLockedAndConfigured ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <Lock className="w-3 h-3" />
                  Ativo • Somente Wi-Fi da Loja
                </span>
              ) : isWaitingFirstBind ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-50 text-amber-700 border border-amber-200">
                  <ShieldAlert className="w-3 h-3" />
                  Aguardando Vínculo do Wi-Fi
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-slate-100 text-slate-600 border border-slate-200">
                  <LockOpen className="w-3 h-3" />
                  Trava Pausada
                </span>
              )}
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              {isWaitingFirstBind
                ? 'O ponto já está protegido! Conectado ao Wi-Fi da pizzaria agora, clique em "Autorizar Este Wi-Fi" para liberar o Totem e a batida de ponto exclusivamente na sua rede atual.'
                : isLockedAndConfigured
                ? 'Qualquer tentativa de bater ponto (pelo Totem ou pelo Meu Ponto) via 4G/5G ou outro Wi-Fi é bloqueada automaticamente.'
                : 'A restrição de rede está pausada. Reative para exigir que o Totem e a batida de ponto funcionem somente no Wi-Fi da loja.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void carregar(true)}
          disabled={loading || saving}
          title="Recarregar diagnóstico de IP da rede atual"
          className="self-end sm:self-start p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-500 cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Resumo técnico da rede vinculada vs rede atual */}
      {!loading && dados && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
              Sua Conexão Atual
            </span>
            <p className="text-xs font-mono font-black text-slate-900 break-all">
              {dados.ip_atual || 'Não identificado'}
            </p>
            <p className="text-[11px] font-bold">
              {dados.esta_na_rede_autorizada ? (
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Você está no Wi-Fi autorizado do Totem
                </span>
              ) : cfg?.configurado ? (
                <span className="text-amber-700">
                  Esta conexão é diferente do Wi-Fi vinculado
                </span>
              ) : (
                <span className="text-slate-500">
                  Pronto para vincular como Wi-Fi oficial
                </span>
              )}
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
              Wi-Fi Autorizado no Totem
            </span>
            {cfg?.configurado ? (
              <>
                <p className="text-xs font-black text-slate-900">
                  {cfg.nome_rede}
                </p>
                <p className="text-[11px] font-mono text-slate-600 break-all">
                  {[
                    cfg.allowed_ipv4 ? `IPv4: ${cfg.allowed_ipv4}` : null,
                    cfg.allowed_ipv6_prefix
                      ? `IPv6: ${cfg.allowed_ipv6_prefix}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' • ')}
                </p>
              </>
            ) : (
              <p className="text-xs font-bold text-amber-600 pt-1">
                Nenhum Wi-Fi vinculado ainda
              </p>
            )}
          </div>
        </div>
      )}

      {/* Ações: Nome da Rede + Botão 1-Clique para Autorizar Este Wi-Fi */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
        <input
          type="text"
          value={nomeRede}
          onChange={(e) => setNomeRede(e.target.value)}
          placeholder="Nome de identificação (ex: Wi-Fi Imperial Pizza)"
          className="flex-1 px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs font-bold text-slate-800 focus:border-slate-900 focus:outline-none"
        />

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <button
            type="button"
            disabled={saving || loading}
            onClick={() => void handleAutorizarWifiAtual()}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-black shadow-sm transition-all cursor-pointer whitespace-nowrap"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Wifi className="w-4 h-4" />
            )}
            <span>
              {cfg?.configurado
                ? 'Atualizar para Este Wi-Fi'
                : 'Autorizar Este Wi-Fi'}
            </span>
          </button>

          {cfg?.configurado && (
            <button
              type="button"
              disabled={saving || loading}
              onClick={() => void handleToggleAtivo()}
              className="px-3.5 py-2.5 rounded-2xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              {cfg.ativo ? 'Pausar Trava' : 'Reativar Trava'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
