'use client';

import {
  ArrowUpDown,
  Building2,
  MoreHorizontal,
  Pencil,
  Printer,
  Scale,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils/cn';
import type { Insumo } from '../../types';

interface InventoryItemActionsProps {
  item: Insumo;
  onEdit: (insumo: Insumo) => void;
  onDelete: (insumo: Insumo) => void;
  onQuickAdjust?: (insumo: Insumo) => void;
  onViewSupplier?: (insumo: Insumo) => void;
  onPrintEtiqueta?: (insumo: Insumo) => void;
  onWeighProduct?: (insumo: Insumo) => void;
  layout?: 'row' | 'grid';
}

export function InventoryItemActions({
  item,
  onEdit,
  onDelete,
  onQuickAdjust,
  onViewSupplier,
  onPrintEtiqueta,
  onWeighProduct,
  layout = 'grid',
}: InventoryItemActionsProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-1.5 shrink-0',
        layout === 'grid' ? 'justify-end' : 'justify-end'
      )}
    >
      {/* 1. Ajustar quantidade (somente ícone) */}
      {onQuickAdjust && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => onQuickAdjust(item)}
                aria-label={`Ajustar estoque de ${item.nome}`}
                className="size-8 rounded-lg border-slate-200/90 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200"
              />
            }
          >
            <ArrowUpDown className="size-3.5" />
          </TooltipTrigger>
          <TooltipContent>Ajustar estoque (entrada / saída)</TooltipContent>
        </Tooltip>
      )}

      {/* 2. Pesar / Porcionar (somente ícone) */}
      {onWeighProduct && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => onWeighProduct(item)}
                aria-label={`Pesar ${item.nome}`}
                className="size-8 rounded-lg border-slate-200/90 text-teal-700 hover:bg-teal-50 hover:text-teal-800 hover:border-teal-200"
              />
            }
          >
            <Scale className="size-3.5" />
          </TooltipTrigger>
          <TooltipContent>Pesar / porcionar para Produtos Pesados</TooltipContent>
        </Tooltip>
      )}

      {/* 3. Imprimir etiqueta (somente ícone, fora do menu) */}
      {onPrintEtiqueta && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => onPrintEtiqueta(item)}
                aria-label={`Imprimir etiqueta de ${item.nome}`}
                className="size-8 rounded-lg border-slate-200/90 text-sky-600 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-200"
              />
            }
          >
            <Printer className="size-3.5" />
          </TooltipTrigger>
          <TooltipContent>Imprimir etiqueta</TooltipContent>
        </Tooltip>
      )}

      {/* Menu Dropdown para ações secundárias e destrutivas */}
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger
            render={
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Mais ações para ${item.nome}`}
                    className="size-8 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100"
                  />
                }
              />
            }
          >
            <MoreHorizontal className="size-4" />
          </TooltipTrigger>
          <TooltipContent>Mais ações</TooltipContent>
        </Tooltip>

        <DropdownMenuContent align="end" sideOffset={6}>
          <DropdownMenuLabel className="truncate max-w-44">{item.nome}</DropdownMenuLabel>
          <DropdownMenuSeparator />

          {(item.fornecedor || onViewSupplier) && (
            <DropdownMenuItem
              onClick={() => (onViewSupplier ? onViewSupplier(item) : onEdit(item))}
            >
              <Building2 className="text-indigo-600" />
              <span>Ver fornecedor</span>
            </DropdownMenuItem>
          )}

          <DropdownMenuItem onClick={() => onEdit(item)}>
            <Pencil className="text-amber-600" />
            <span>Editar insumo</span>
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem variant="destructive" onClick={() => onDelete(item)}>
            <Trash2 />
            <span>Excluir insumo</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
