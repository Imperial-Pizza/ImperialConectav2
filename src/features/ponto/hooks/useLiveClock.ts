'use client';

import { useEffect, useState } from 'react';

export function useLiveClock(serverIsoOrDateTime?: string | null) {
  const [mounted, setMounted] = useState(false);
  const [offsetMs, setOffsetMs] = useState(0);
  const [nowMs, setNowMs] = useState<number>(0);

  useEffect(() => {
    setMounted(true);
    setNowMs(Date.now());

    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!serverIsoOrDateTime) return;
    const normalized = serverIsoOrDateTime.includes('T')
      ? serverIsoOrDateTime
      : serverIsoOrDateTime.replace(' ', 'T') + '-03:00';
    const parsed = Date.parse(normalized);
    if (!Number.isNaN(parsed)) {
      setOffsetMs(parsed - Date.now());
    }
  }, [serverIsoOrDateTime]);

  if (!mounted) {
    return {
      nowMs: 0,
      timeStr: '--:--:--',
      dateFullStr: '\u00A0',
    };
  }

  const syncedMs = nowMs + offsetMs;
  const syncedDate = new Date(syncedMs);

  const timeStr = syncedDate.toLocaleTimeString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const dateFullStr = syncedDate.toLocaleDateString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  return {
    nowMs: syncedMs,
    timeStr,
    dateFullStr,
  };
}
