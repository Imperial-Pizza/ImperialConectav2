'use client';

import { Scale } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils/cn';
import { InventoryStockProgress } from './InventoryStockProgress';

interface InventoryStockInfoProps {
  qtd: number;
  min: number;
  unidade: string;
  pesoPesado: number;
  isBaixo: boolean;
  onClickPesoPesado?: () => void;
}

export function InventoryStockInfo({
  qtd,
  min,
  unidade,
  pesoPesado,
  isBaixo,
  onClickPesoPesado,
}: InventoryStockInfoProps) {
  return (
    <div className="flex items-center gap-2 flex-wrap min-w-0">
      {/* Quantidade disponível em destaque */}
      <Tooltip>
        <TooltipTrigger
          render={
            <span
              className={cn(
                'inline-flex items-baseline gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold tabular-nums cursor-default',
                isBaixo
                  ? 'bg-red-50 border-red-200/80 text-red-700'
                  : 'bg-slate-100/90 border-slate-200/80 text-slate-900'
              )}
            />
          }
        >
          <span>{qtd}</span>
          <span className={cn('text-[11px] font-medium', isBaixo ? 'text-red-600/80' : 'text-slate-500')}>
            {unidade}
          </span>
        </TooltipTrigger>
        <TooltipContent>Quantidade disponível em estoque</TooltipContent>
      </Tooltip>

      {/* Quantidade pesada agrupada logo ao lado (quando houver) */}
      {pesoPesado > 0 && (
        <Tooltip>
          <TooltipTrigger
            render={
              onClickPesoPesado ? (
                <button
                  type="button"
                  onClick={onClickPesoPesado}
                  className="inline-flex items-center gap-1 rounded-md border border-teal-200/70 bg-teal-50/80 hover:bg-teal-100/80 hover:border-teal-300 px-2 py-0.5 text-xs font-medium text-teal-700 tabular-nums cursor-pointer transition-colors"
                />
              ) : (
                <span className="inline-flex items-center gap-1 rounded-md border border-teal-200/70 bg-teal-50/80 px-2 py-0.5 text-xs font-medium text-teal-700 tabular-nums cursor-default" />
              )
            }
          >
            <Scale className="size-3 text-teal-600 shrink-0" />
            <span>
              {pesoPesado} {unidade}
            </span>
          </TooltipTrigger>
          <TooltipContent>
            {onClickPesoPesado
              ? 'Quantidade pesada / porcionada — clique para dar baixa'
              : 'Quantidade fracionada / pesada vinculada a este insumo'}
          </TooltipContent>
        </Tooltip>
      )}

      <span className="text-slate-300 text-xs select-none" aria-hidden="true">
        ·
      </span>

      {/* Quantidade mínima */}
      <InventoryStockProgress min={min} unidade={unidade} />
    </div>
  );
}
