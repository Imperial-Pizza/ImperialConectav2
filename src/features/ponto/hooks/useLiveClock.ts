'use client';

import { useEffect, useState } from 'react';

export function useLiveClock(serverIsoOrDateTime?: string | null) {
  const [offsetMs, setOffsetMs] = useState(0);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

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

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const syncedDate = new Date(nowMs + offsetMs);

  const timeStr = syncedDate.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const dateFullStr = syncedDate.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  return {
    nowMs: nowMs + offsetMs,
    timeStr,
    dateFullStr,
  };
}
