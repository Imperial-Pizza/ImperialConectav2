'use client';

import { InventoryItemCard } from './InventoryItemCard';
import type { Insumo } from '../../types';

interface EstoqueCardsProps {
  items: Insumo[];
  weighedByInsumoId?: Record<number, number>;
  onEdit: (insumo: Insumo) => void;
  onDelete: (insumo: Insumo) => void;
  onQuickAdjust?: (insumo: Insumo) => void;
  onViewSupplier?: (insumo: Insumo) => void;
  onPrintEtiqueta?: (insumo: Insumo) => void;
  onWeighProduct?: (insumo: Insumo, mode?: 'pesar' | 'saida') => void;
}

export function EstoqueCards({
  items,
  weighedByInsumoId = {},
  onEdit,
  onDelete,
  onQuickAdjust,
  onViewSupplier,
  onPrintEtiqueta,
  onWeighProduct,
}: EstoqueCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {items.map((item) => (
        <InventoryItemCard
          key={item.id}
          item={item}
          pesoPesado={weighedByInsumoId[item.id] ?? 0}
          layout="grid"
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
