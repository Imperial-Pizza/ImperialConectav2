'use client';

import { BarChart3, Eye, FileSpreadsheet } from 'lucide-react';
import type { RelatorioCatalogoItem } from '../types';

interface RelatoriosCardsProps {
  items: RelatorioCatalogoItem[];
  onSelectRelatorio: (item: RelatorioCatalogoItem) => void;
}

export function RelatoriosCards({
  items,
  onSelectRelatorio,
}: RelatoriosCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {items.map((item) => {
        const initials = item.titulo
          .split(' ')
          .slice(0, 2)
          .map((n) => n[0])
          .join('')
          .toUpperCase();

        return (
          <article
            key={item.id}
            onClick={() => onSelectRelatorio(item)}
            className="relative overflow-hidden bg-white border border-slate-200/90 rounded-3xl p-5 shadow-xs transition-all flex flex-col justify-between group hover:border-slate-300 hover:shadow-md cursor-pointer"
          >
            <div className="space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-sm border border-slate-700">
                      {initials || <BarChart3 className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-black text-slate-900 text-sm leading-snug group-hover:text-red-600 transition-colors truncate">
                        {item.titulo}
                      </h3>
                      <span className="font-mono text-[10px] font-bold text-slate-500">
                        Código: {item.codigo}
                      </span>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200/80 shrink-0">
                    {item.categoria}
                  </span>
                </div>

                <p
                  className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed"
                  title={item.descricao}
                >
                  {item.descricao}
                </p>

                {item.tags.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {item.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-lg text-[10px] font-bold border bg-slate-100 text-slate-700 border-slate-200/80 flex items-center gap-1"
                      >
                        <FileSpreadsheet className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate max-w-[110px]">{tag}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div
                className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => onSelectRelatorio(item)}
                  title={`Abrir ${item.titulo}`}
                  aria-label={`Visualizar ${item.titulo}`}
                  className="w-9 h-9 rounded-xl bg-red-600 hover:bg-red-700 text-white flex items-center justify-center transition-all shadow-sm shadow-red-600/20 active:scale-95 cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
