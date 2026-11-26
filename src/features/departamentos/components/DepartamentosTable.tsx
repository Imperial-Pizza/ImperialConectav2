'use client';

import {
  Boxes,
  Clock,
  Eye,
  Hash,
  Users,
} from 'lucide-react';
import type { Departamento } from '../types';

interface DepartamentosTableProps {
  items: Departamento[];
  onViewDetail: (dep: Departamento) => void;
}

export function DepartamentosTable({ items, onViewDetail }: DepartamentosTableProps) {
  return (
    <div className="space-y-3">
      {items.map((item) => {
        const codigoCurto = (item.codigo || 'DEP').slice(0, 6);
        const modulos = item.modulos || [];

        return (
          <div
            key={item.id}
            onClick={() => onViewDetail(item)}
            className="relative overflow-hidden bg-white border border-slate-200/90 rounded-3xl p-4 sm:p-5 shadow-xs transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4 group hover:border-slate-300 hover:shadow-md cursor-pointer"
          >
            {/* Conteúdo do Departamento */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 flex-1 w-full">
              {/* Lado Esquerdo: Box de Código + Informações do Departamento */}
              <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                {/* Badge Box estilo CMD */}
                <div className="flex flex-col items-center shrink-0">
                  <div className="w-14 h-14 rounded-2xl bg-indigo-50/80 border border-indigo-200/70 flex flex-col items-center justify-center shadow-2xs group-hover:scale-105 transition-transform px-1">
                    <span className="text-[9px] font-black uppercase tracking-wider text-indigo-500">
                      SETOR
                    </span>
                    <span className="text-xs font-black font-mono text-indigo-700 leading-none truncate max-w-full">
                      {codigoCurto}
                    </span>
                  </div>
                </div>

                {/* Informações Centrais */}
                <div className="space-y-1.5 min-w-0 flex-1">
                  {/* Linha 1: Nome do Departamento + Centro de Custo + Código */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-black text-slate-900 group-hover:text-red-600 transition-colors">
                      {item.nome}
                    </h3>

                    {item.centroCusto && (
                      <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200/80 flex items-center gap-1 shrink-0">
                        <Hash className="w-3 h-3 text-amber-600" />
                        CC: {item.centroCusto}
                      </span>
                    )}

                    <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200 shrink-0">
                      {item.codigo}
                    </span>
                  </div>

                  {/* Linha 2: Equipe + Chips de Módulos */}
                  <div className="flex items-center gap-2 text-xs text-slate-500 font-medium flex-wrap">
                    <span className="flex items-center gap-1 text-slate-600">
                      <Users className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <strong className="text-slate-800 font-mono">{item.colaboradoresCount}</strong>{' '}
                      {item.colaboradoresCount === 1 ? 'colaborador vinculado' : 'colaboradores vinculados'}
                    </span>

                    {modulos.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap pl-1">
                        {modulos.slice(0, 4).map((mod) => (
                          <span
                            key={mod.slug}
                            title={`${mod.nome} (${mod.rota})`}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold border flex items-center gap-1 ${
                              mod.status === 'ativo'
                                ? 'bg-slate-100 text-slate-700 border-slate-200/80'
                                : 'bg-amber-50 text-amber-700 border-amber-200/70'
                            }`}
                          >
                            <Boxes className="w-2.5 h-2.5 shrink-0" />
                            <span>{mod.nome}</span>
                          </span>
                        ))}
                        {modulos.length > 4 && (
                          <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                            +{modulos.length - 4}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Linha 3: Descrição (se houver) */}
                  {item.descricao && (
                    <p className="text-[11px] text-slate-400 font-normal truncate" title={item.descricao}>
                      {item.descricao}
                    </p>
                  )}
                </div>
              </div>

              {/* Lado Direito: Botão de Ação */}
              <div
                className="flex items-center gap-2 shrink-0 self-end lg:self-center pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100 w-full lg:w-auto justify-end"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => onViewDetail(item)}
                  title={`Ver equipe e módulos de ${item.nome}`}
                  aria-label={`Ver detalhes de ${item.nome}`}
                  className="w-9 h-9 rounded-xl bg-red-600 hover:bg-red-700 text-white flex items-center justify-center transition-all shadow-sm shadow-red-600/20 active:scale-95 cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
