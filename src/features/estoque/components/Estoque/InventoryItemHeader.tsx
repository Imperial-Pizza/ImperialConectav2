'use client';

import { Building2 } from 'lucide-react';
import type { Insumo } from '../../types';

interface InventoryItemHeaderProps {
  item: Insumo;
  onViewSupplier?: (insumo: Insumo) => void;
  onEdit?: (insumo: Insumo) => void;
}

export function InventoryItemHeader({
  item,
  onViewSupplier,
  onEdit,
}: InventoryItemHeaderProps) {
  return (
    <div className="min-w-0 flex items-baseline gap-2 flex-wrap">
      <h3
        className="text-[15px] font-semibold text-slate-900 tracking-tight leading-snug truncate"
        title={item.nome}
      >
        {item.nome}
      </h3>

      {item.fornecedor && (
        <button
          type="button"
          onClick={() => (onViewSupplier ? onViewSupplier(item) : onEdit?.(item))}
          className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-700 transition-colors truncate max-w-[180px] cursor-pointer"
          title={`Fornecedor: ${item.fornecedor}`}
        >
          <Building2 className="size-3 shrink-0" />
          <span className="truncate">{item.fornecedor}</span>
        </button>
      )}

      {item.observacoes && (
        <span
          className="text-xs text-slate-400 truncate max-w-[200px]"
          title={item.observacoes}
        >
          · {item.observacoes}
        </span>
      )}
    </div>
  );
}
