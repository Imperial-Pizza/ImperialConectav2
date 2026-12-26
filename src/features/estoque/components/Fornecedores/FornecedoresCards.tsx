'use client';

import { SupplierItemCard } from './SupplierItemCard';
import type { Fornecedor } from '../../types';

interface FornecedoresCardsProps {
  items: Fornecedor[];
  onEdit: (fornecedor: Fornecedor) => void;
  onDelete: (fornecedor: Fornecedor) => void;
  onToggleStatus: (id: number) => void;
}

export function FornecedoresCards({
  items,
  onEdit,
  onDelete,
  onToggleStatus,
}: FornecedoresCardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
      {items.map((item) => (
        <SupplierItemCard
          key={item.id}
          item={item}
          layout="grid"
          onEdit={onEdit}
          onDelete={onDelete}
          onToggleStatus={onToggleStatus}
        />
      ))}
    </div>
  );
}
