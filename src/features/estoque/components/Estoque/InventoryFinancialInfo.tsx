'use client';

import { getPrecoLabelPorUnidade } from '../../utils/constants';
import { formatCurrency } from '../../utils/format';
import { cn } from '@/lib/utils/cn';

interface InventoryFinancialInfoProps {
  custoUnitario: number;
  valorTotal: number;
  unidade: string;
  className?: string;
}

export function InventoryFinancialInfo({
  custoUnitario,
  valorTotal,
  unidade,
  className,
}: InventoryFinancialInfoProps) {
  const precoLabel = getPrecoLabelPorUnidade(unidade);

  return (
    <div className={cn('min-w-0 space-y-0.5 whitespace-nowrap', className)}>
      <p className="text-sm sm:text-[15px] font-semibold text-slate-900 tabular-nums tracking-tight leading-snug">
        {formatCurrency(valorTotal)}
      </p>
      <p
        className="text-xs text-slate-500 tabular-nums truncate"
        title={precoLabel}
      >
        {formatCurrency(custoUnitario)}/{unidade}
      </p>
    </div>
  );
}
