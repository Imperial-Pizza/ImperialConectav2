'use client';

import {
  CreditCard,
  Mail,
  MapPin,
  MoreHorizontal,
  Pencil,
  Phone,
  Trash2,
  Truck,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils/cn';
import type { Fornecedor } from '../../types';

export interface SupplierItemCardProps {
  item: Fornecedor;
  layout?: 'row' | 'grid';
  onEdit: (fornecedor: Fornecedor) => void;
  onDelete: (fornecedor: Fornecedor) => void;
  onToggleStatus: (id: number) => void;
}

export function SupplierItemCard({
  item,
  layout = 'grid',
  onEdit,
  onDelete,
  onToggleStatus,
}: SupplierItemCardProps) {
  const isAtivo = item.status === 'ativo';
  const rawPhone = item.telefone.replace(/\D/g, '');
  const whatsappUrl = rawPhone
    ? `https://wa.me/55${rawPhone}?text=${encodeURIComponent(
        `Olá ${item.contatoNome || ''}, falo da Imperial Pizza sobre nossos pedidos.`
      )}`
    : null;

  const cardSurface = isAtivo
    ? 'bg-white border border-slate-200/90 hover:border-slate-300'
    : 'bg-slate-50/50 border border-slate-200/70 hover:border-slate-300/90 opacity-80';

  const statusPill = (
    <button
      type="button"
      onClick={() => onToggleStatus(item.id)}
      title="Clique para alternar o status do fornecedor"
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider border transition-colors cursor-pointer shrink-0',
        isAtivo
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80 hover:bg-emerald-100'
          : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
      )}
    >
      <span
        className={cn(
          'w-1.5 h-1.5 rounded-full',
          isAtivo ? 'bg-emerald-500' : 'bg-slate-400'
        )}
      />
      <span>{isAtivo ? 'Ativo' : 'Inativo'}</span>
    </button>
  );

  const headerBlock = (
    <div className="min-w-0 space-y-1">
      <div className="flex items-center gap-2 flex-wrap">
        <h3
          className="text-[15px] font-semibold text-slate-900 tracking-tight leading-snug truncate"
          title={item.nome}
        >
          {item.nome}
        </h3>

        {statusPill}

        {item.categoria && (
          <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/70 shrink-0">
            {item.categoria}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 text-xs text-slate-400 flex-wrap">
        {item.razaoSocial && (
          <span className="truncate max-w-[220px]" title={item.razaoSocial}>
            {item.razaoSocial}
          </span>
        )}

        {item.cnpj && (
          <>
            {item.razaoSocial && <span aria-hidden="true">·</span>}
            <span className="font-mono tabular-nums">{item.cnpj}</span>
          </>
        )}

        {item.cidade && (
          <>
            {(item.razaoSocial || item.cnpj) && <span aria-hidden="true">·</span>}
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3 shrink-0" />
              {item.cidade}
              {item.estado ? `/${item.estado}` : ''}
            </span>
          </>
        )}
      </div>
    </div>
  );

  const contactAndTermsBlock = (
    <div className="flex items-center gap-x-3 gap-y-1.5 text-xs text-slate-500 flex-wrap">
      {item.contatoNome && (
        <span className="inline-flex items-center gap-1 font-medium text-slate-700">
          <User className="size-3.5 text-slate-400 shrink-0" />
          {item.contatoNome}
        </span>
      )}

      {item.telefone && (
        <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-600">
          <Phone className="size-3.5 text-slate-400 shrink-0" />
          {item.telefone}
        </span>
      )}

      {item.prazoEntrega && (
        <span className="inline-flex items-center gap-1 text-slate-600">
          <Truck className="size-3.5 text-slate-400 shrink-0" />
          <span>{item.prazoEntrega}</span>
        </span>
      )}

      {item.condicaoPagamento && (
        <span className="inline-flex items-center gap-1 text-slate-600">
          <CreditCard className="size-3.5 text-slate-400 shrink-0" />
          <span>{item.condicaoPagamento}</span>
        </span>
      )}
    </div>
  );

  const insumosBlock =
    item.insumosVinculados && item.insumosVinculados.length > 0 ? (
      <div className="flex items-center gap-1.5 flex-wrap">
        {item.insumosVinculados.map((insumo) => (
          <span
            key={insumo}
            className="text-[11px] bg-slate-50 text-slate-600 px-2 py-0.5 rounded-md border border-slate-200/80"
          >
            {insumo}
          </span>
        ))}
      </div>
    ) : null;

  const actionsBlock = (
    <div className="flex items-center gap-1.5 shrink-0 justify-end">
      {whatsappUrl && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="outline"
                size="icon"
                nativeButton={false}
                className="size-8 rounded-lg border-slate-200/90 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200"
                render={
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Abrir WhatsApp de ${item.nome}`}
                  />
                }
              />
            }
          >
            <Phone className="size-3.5" />
          </TooltipTrigger>
          <TooltipContent>Chamar no WhatsApp</TooltipContent>
        </Tooltip>
      )}

      {item.email && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="outline"
                size="icon"
                nativeButton={false}
                className="size-8 rounded-lg border-slate-200/90 text-blue-600 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200"
                render={
                  <a
                    href={`mailto:${item.email}`}
                    aria-label={`Enviar e-mail para ${item.nome}`}
                  />
                }
              />
            }
          >
            <Mail className="size-3.5" />
          </TooltipTrigger>
          <TooltipContent>{item.email}</TooltipContent>
        </Tooltip>
      )}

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

          <DropdownMenuItem onClick={() => onEdit(item)}>
            <Pencil className="text-amber-600" />
            <span>Editar fornecedor</span>
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem variant="destructive" onClick={() => onDelete(item)}>
            <Trash2 />
            <span>Excluir fornecedor</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );

  if (layout === 'row') {
    return (
      <TooltipProvider>
        <Card
          size="sm"
          className={cn(
            'px-4 py-3.5 sm:px-5 sm:py-4 rounded-2xl shadow-xs hover:shadow-sm transition-all ring-0',
            cardSurface
          )}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-6">
            <div className="min-w-0 flex-1 space-y-2">
              {headerBlock}
              {contactAndTermsBlock}
              {insumosBlock}
            </div>

            <div className="flex items-center justify-end gap-4 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0">
              {actionsBlock}
            </div>
          </div>
        </Card>
      </TooltipProvider>
    );
  }

  return (
    <TooltipProvider>
      <Card
        className={cn(
          'p-4 sm:p-5 rounded-2xl shadow-xs hover:shadow-sm justify-between gap-4 transition-all ring-0',
          cardSurface
        )}
      >
        <div className="space-y-3">
          {headerBlock}
          {contactAndTermsBlock}
          {insumosBlock}
          {item.observacoes && (
            <p
              className="text-xs text-slate-500 bg-slate-50 px-2.5 py-2 rounded-lg border border-slate-200/70 line-clamp-2"
              title={item.observacoes}
            >
              {item.observacoes}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400 truncate">
            {item.email || 'Sem e-mail'}
          </span>
          {actionsBlock}
        </div>
      </Card>
    </TooltipProvider>
  );
}
