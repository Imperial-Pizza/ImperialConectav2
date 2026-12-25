'use client';

import { useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';

interface LiveStatusBadgeProps {
  lastUpdatedAt: Date | null;
  hasError?: boolean;
  isRefreshing?: boolean;
  enabled?: boolean;
  onRefresh?: () => void;
}

function formatRelative(date: Date | null, nowMs: number): string {
  if (!date) return 'Sincronizando...';
  const diffSec = Math.max(0, Math.floor((nowMs - date.getTime()) / 1000));
  if (diffSec < 5) return 'Atualizado agora';
  if (diffSec < 60) return `Atualizado há ${diffSec}s`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `Atualizado há ${mins} min`;
  const hours = Math.floor(mins / 60);
  return `Atualizado há ${hours}h`;
}

export function LiveStatusBadge({
  lastUpdatedAt,
  hasError = false,
  isRefreshing = false,
  enabled = true,
  onRefresh,
}: LiveStatusBadgeProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, []);

  if (hasError) {
    return (
      <button
        type="button"
        onClick={onRefresh}
        title="Clique para tentar atualizar agora"
        className="inline-flex items-center gap-2 px-3 py-2 rounded-2xl bg-amber-50 hover:bg-amber-100/80 border border-amber-200 text-amber-800 text-xs font-bold transition-all cursor-pointer"
      >
        <WifiOff className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        <span>Sem conexão · tentando novamente</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onRefresh}
      disabled={isRefreshing}
      title="Atualização automática ativa · Clique para atualizar agora"
      className="inline-flex items-center gap-2 px-3 py-2 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200/90 text-slate-600 hover:text-slate-900 text-xs font-semibold transition-all cursor-pointer disabled:opacity-70"
    >
      {isRefreshing ? (
        <RefreshCw className="w-3.5 h-3.5 text-emerald-600 animate-spin shrink-0" />
      ) : (
        <span
          className={`w-2 h-2 rounded-full shrink-0 ${
            enabled ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
          }`}
        />
      )}
      <span className="tabular-nums">
        {formatRelative(lastUpdatedAt, nowMs)}
      </span>
    </button>
  );
}
