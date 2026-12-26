'use client';

import { Card } from '@/components/ui/card';
import { TooltipProvider } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils/cn';
import { isEstoqueBaixo, valorTotalInsumo } from '../../services/estoqueService';
import type { Insumo } from '../../types';
import { InventoryItemHeader } from './InventoryItemHeader';
import { InventoryStockInfo } from './InventoryStockInfo';
import { InventoryFinancialInfo } from './InventoryFinancialInfo';
import { InventoryItemActions } from './InventoryItemActions';

export interface InventoryItemCardProps {
  item: Insumo;
  pesoPesado?: number;
  layout?: 'row' | 'grid';
  onEdit: (insumo: Insumo) => void;
  onDelete: (insumo: Insumo) => void;
  onQuickAdjust?: (insumo: Insumo) => void;
  onViewSupplier?: (insumo: Insumo) => void;
  onPrintEtiqueta?: (insumo: Insumo) => void;
  onWeighProduct?: (insumo: Insumo, mode?: 'pesar' | 'saida') => void;
}

export function InventoryItemCard({
  item,
  pesoPesado = 0,
  layout = 'grid',
  onEdit,
  onDelete,
  onQuickAdjust,
  onViewSupplier,
  onPrintEtiqueta,
  onWeighProduct,
}: InventoryItemCardProps) {
  const isBaixo = isEstoqueBaixo(item);
  const valorTotal = valorTotalInsumo(item);

  const cardBorder = isBaixo
    ? 'border border-red-200/90 hover:border-red-300'
    : 'border border-slate-200/90 hover:border-slate-300';

  if (layout === 'row') {
    return (
      <TooltipProvider>
        <Card
          size="sm"
          className={cn(
            'bg-white px-4 py-3.5 sm:px-5 sm:py-4 rounded-2xl shadow-xs hover:shadow-sm transition-all ring-0',
            cardBorder
          )}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-6">
            {/* Bloco Esquerdo Coeso: Nome + Estoque + Pesado + Mínimo/% juntos */}
            <div className="min-w-0 flex-1 space-y-2">
              <InventoryItemHeader
                item={item}
                onViewSupplier={onViewSupplier}
                onEdit={onEdit}
              />

              <InventoryStockInfo
                qtd={item.qtd}
                min={item.min}
                unidade={item.unidade}
                pesoPesado={pesoPesado}
                isBaixo={isBaixo}
                onClickPesoPesado={
                  onWeighProduct ? () => onWeighProduct(item, 'saida') : undefined
                }
              />
            </div>

            {/* Bloco Direito: Financeiro + Ações */}
            <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-5 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0">
              <InventoryFinancialInfo
                custoUnitario={item.custoUnitario}
                valorTotal={valorTotal}
                unidade={item.unidade}
                className="text-left sm:text-right"
              />

              <div className="hidden sm:block h-8 w-px bg-slate-100" aria-hidden="true" />

              <InventoryItemActions
                item={item}
                onEdit={onEdit}
                onDelete={onDelete}
                onQuickAdjust={onQuickAdjust}
                onViewSupplier={onViewSupplier}
                onPrintEtiqueta={onPrintEtiqueta}
                onWeighProduct={onWeighProduct}
                layout="row"
              />
            </div>
          </div>
        </Card>
      </TooltipProvider>
    );
  }

  // Visualização em Grade (Cards) seguindo o mesmo agrupamento limpo
  return (
    <TooltipProvider>
      <Card
        className={cn(
          'bg-white p-4 sm:p-5 rounded-2xl shadow-xs hover:shadow-sm justify-between gap-4 transition-all ring-0',
          cardBorder
        )}
      >
        <div className="space-y-2.5">
          <InventoryItemHeader
            item={item}
            onViewSupplier={onViewSupplier}
            onEdit={onEdit}
          />

          <InventoryStockInfo
            qtd={item.qtd}
            min={item.min}
            unidade={item.unidade}
            pesoPesado={pesoPesado}
            isBaixo={isBaixo}
            onClickPesoPesado={
              onWeighProduct ? () => onWeighProduct(item, 'saida') : undefined
            }
          />
        </div>

        <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
          <InventoryFinancialInfo
            custoUnitario={item.custoUnitario}
            valorTotal={valorTotal}
            unidade={item.unidade}
            className="text-left"
          />

          <InventoryItemActions
            item={item}
            onEdit={onEdit}
            onDelete={onDelete}
            onQuickAdjust={onQuickAdjust}
            onViewSupplier={onViewSupplier}
            onPrintEtiqueta={onPrintEtiqueta}
            onWeighProduct={onWeighProduct}
            layout="row"
          />
        </div>
      </Card>
    </TooltipProvider>
  );
}
