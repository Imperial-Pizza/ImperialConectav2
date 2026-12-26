'use client';

import { LayoutGrid, List, Plus, Search } from 'lucide-react';
import type { Montador, ViewMode } from '../types';

interface ComandasToolbarProps {
  busca: string;
  onBuscaChange: (value: string) => void;
  montadorFiltro: string;
  onMontadorFiltroChange: (value: string) => void;
  montadores: Montador[];
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onAdicionarComanda: () => void;
  turnoEncerrado: boolean;
  canAdicionar?: boolean;
}

export function ComandasToolbar({
  busca,
  onBuscaChange,
  montadorFiltro,
  onMontadorFiltroChange,
  montadores,
  viewMode,
  onViewModeChange,
  onAdicionarComanda,
  turnoEncerrado,
  canAdicionar = true,
}: ComandasToolbarProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            Comandas da operação
          </h2>
          <p className="text-xs text-slate-500">
            No forno aparecem primeiro · clique na comanda ou no botão de etapa para avançar.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <div
            className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/70"
            role="group"
            aria-label="Modo de visualização"
          >
            <button
              type="button"
              onClick={() => onViewModeChange('list')}
              aria-pressed={viewMode === 'list'}
              title="Visualização em lista"
              className={`p-2 rounded-lg transition-all cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              aria-pressed={viewMode === 'grid'}
              title="Visualização em grade"
              className={`p-2 rounded-lg transition-all cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>

          {canAdicionar && (
            <button
              type="button"
              disabled={turnoEncerrado}
              onClick={onAdicionarComanda}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-sm transition-all active:scale-[0.98] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar comanda</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={busca}
            onChange={(e) => onBuscaChange(e.target.value)}
            placeholder="Buscar comanda, montador..."
            className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all"
          />
        </div>

        <select
          value={montadorFiltro}
          onChange={(e) => onMontadorFiltroChange(e.target.value)}
          aria-label="Filtrar por montador"
          className="h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all"
        >
          <option value="todos">Todos os montadores</option>
          {montadores.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nome}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
