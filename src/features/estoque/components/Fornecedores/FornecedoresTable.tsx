'use client';

import { SupplierItemCard } from './SupplierItemCard';
import type { Fornecedor } from '../../types';

interface FornecedoresTableProps {
  items: Fornecedor[];
  onEdit: (fornecedor: Fornecedor) => void;
  onDelete: (fornecedor: Fornecedor) => void;
  onToggleStatus: (id: number) => void;
}

export function FornecedoresTable({
  items,
  onEdit,
  onDelete,
  onToggleStatus,
}: FornecedoresTableProps) {
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <SupplierItemCard
          key={item.id}
          item={item}
          layout="row"
          onEdit={onEdit}
          onDelete={onDelete}
          onToggleStatus={onToggleStatus}
        />
      ))}
    </div>
  );
}
