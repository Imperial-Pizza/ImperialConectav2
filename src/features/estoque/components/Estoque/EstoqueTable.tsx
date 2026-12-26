'use client';

import { InventoryItemCard } from './InventoryItemCard';
import type { Insumo } from '../../types';

interface EstoqueTableProps {
  items: Insumo[];
  weighedByInsumoId?: Record<number, number>;
  onEdit: (insumo: Insumo) => void;
  onDelete: (insumo: Insumo) => void;
  onQuickAdjust?: (insumo: Insumo) => void;
  onViewSupplier?: (insumo: Insumo) => void;
  onPrintEtiqueta?: (insumo: Insumo) => void;
  onWeighProduct?: (insumo: Insumo, mode?: 'pesar' | 'saida') => void;
}

export function EstoqueTable({
  items,
  weighedByInsumoId = {},
  onEdit,
  onDelete,
  onQuickAdjust,
  onViewSupplier,
  onPrintEtiqueta,
  onWeighProduct,
}: EstoqueTableProps) {
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <InventoryItemCard
          key={item.id}
          item={item}
          pesoPesado={weighedByInsumoId[item.id] ?? 0}
          layout="row"
          onEdit={onEdit}
          onDelete={onDelete}
          onQuickAdjust={onQuickAdjust}
          onViewSupplier={onViewSupplier}
          onPrintEtiqueta={onPrintEtiqueta}
          onWeighProduct={onWeighProduct}
        />
      ))}
    </div>
  );
}
