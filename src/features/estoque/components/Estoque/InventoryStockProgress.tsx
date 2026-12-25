'use client';

import { cn } from '@/lib/utils/cn';

interface InventoryStockProgressProps {
  min: number;
  unidade: string;
  compact?: boolean;
}

export function InventoryStockProgress({
  min,
  unidade,
  compact = false,
}: InventoryStockProgressProps) {
  return (
    <span
      className={cn(
        'text-slate-500 tabular-nums',
        compact ? 'text-[11px]' : 'text-xs'
      )}
    >
      Mín. {min} {unidade}
    </span>
  );
}
