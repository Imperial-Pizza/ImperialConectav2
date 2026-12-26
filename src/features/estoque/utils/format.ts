export function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

const COMPACT_TIERS: { limit: number; suffix: string }[] = [
  { limit: 1_000_000_000_000, suffix: 'T' },
  { limit: 1_000_000_000, suffix: 'B' },
  { limit: 1_000_000, suffix: 'M' },
  { limit: 1_000, suffix: 'K' },
];

export function formatCompactCurrency(value: number): string {
  if (!Number.isFinite(value)) return formatCurrency(0);

  const abs = Math.abs(value);
  if (abs < 1_000) {
    return formatCurrency(value);
  }

  for (let i = 0; i < COMPACT_TIERS.length; i++) {
    const tier = COMPACT_TIERS[i];
    if (abs >= tier.limit) {
      let scaled = abs / tier.limit;
      let suffix = tier.suffix;

      if (Math.round(scaled * 100) / 100 >= 1_000 && i > 0) {
        scaled = abs / COMPACT_TIERS[i - 1].limit;
        suffix = COMPACT_TIERS[i - 1].suffix;
      }

      const formattedNumber = scaled.toLocaleString('pt-BR', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      });

      return `${value < 0 ? '-' : ''}R$ ${formattedNumber}${suffix}`;
    }
  }

  return formatCurrency(value);
}

export function formatPercent(value: number): string {
  return `${value.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}

export function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return '-';
  try {
    const cleanStr = dateStr.includes('T') ? dateStr : dateStr.replace(' ', 'T');
    const d = new Date(cleanStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
}

