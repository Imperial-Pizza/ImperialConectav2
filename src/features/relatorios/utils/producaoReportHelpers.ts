const STORAGE_KEY = 'imperial:relatorios:producao-periodo';

export function getDefaultMonthRange(): { inicio: string; fim: string } {
  const now = new Date();
  // Dia operacional vira às 06:00 (madrugada 00:00–05:59 pertence ao dia anterior)
  if (now.getHours() < 6) {
    now.setDate(now.getDate() - 1);
  }
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return {
    inicio: `${y}-${m}-01`,
    fim: `${y}-${m}-${d}`,
  };
}

export function loadProducaoDateRange(): { inicio: string; fim: string } {
  const fallback = getDefaultMonthRange();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as { inicio?: string; fim?: string };
    if (
      parsed.inicio &&
      parsed.fim &&
      /^\d{4}-\d{2}-\d{2}$/.test(parsed.inicio) &&
      /^\d{4}-\d{2}-\d{2}$/.test(parsed.fim)
    ) {
      return { inicio: parsed.inicio, fim: parsed.fim };
    }
  } catch {
    // Ignora falha de leitura do sessionStorage
  }
  return fallback;
}

export function saveProducaoDateRange(inicio: string, fim: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ inicio, fim }));
  } catch {
    // Ignora falha de escrita do sessionStorage
  }
}

export function formatDateBr(isoDate: string): string {
  if (!isoDate) return '-';
  const [y, m, d] = isoDate.slice(0, 10).split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export function formatTimeBr(isoDatetime: string | null): string {
  if (!isoDatetime) return '-';
  const d = new Date(isoDatetime);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export function downloadCsvFile(filename: string, headers: string[], rows: Array<Array<string | number>>): void {
  const escape = (val: string | number): string => {
    const str = String(val ?? '');
    if (str.includes(';') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [
    headers.map(escape).join(';'),
    ...rows.map((r) => r.map(escape).join(';')),
  ];
  const bom = '\uFEFF';
  const blob = new Blob([bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
