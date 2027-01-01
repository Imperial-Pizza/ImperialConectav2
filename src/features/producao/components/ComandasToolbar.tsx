'use client';

import { useEffect, useRef, useState } from 'react';
import {
  LayoutGrid,
  List,
  LockOpen,
  MoreVertical,
  Plus,
  PowerOff,
  Search,
  X,
} from 'lucide-react';
import type { LiberacaoCozinha, ViewMode } from '../types';

interface ComandasToolbarProps {
  busca: string;
  onBuscaChange: (value: string) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onAdicionarComanda: () => void;
  turnoEncerrado: boolean;
  aguardandoMontador?: boolean;
  liberacao?: LiberacaoCozinha | null;
  canAdicionar?: boolean;
  canEncerrarTurno?: boolean;
  onEncerrarCozinha?: () => void;
  onReabrirCozinha?: () => void;
}

export function ComandasToolbar({
  busca,
  onBuscaChange,
  viewMode,
  onViewModeChange,
  onAdicionarComanda,
  turnoEncerrado,
  aguardandoMontador = false,
  liberacao,
  canAdicionar = true,
  canEncerrarTurno = false,
  onEncerrarCozinha,
  onReabrirCozinha,
}: ComandasToolbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Comandas da operação
            </h2>
            {turnoEncerrado ? (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-[11px] font-bold">
                Cozinha encerrada
              </span>
            ) : aguardandoMontador ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                Aguardando ponto de montador
              </span>
            ) : liberacao?.liberada ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[11px] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                {liberacao.montadoresPresentesCount}{' '}
                {liberacao.montadoresPresentesCount === 1
                  ? 'montador em turno'
                  : 'montadores em turno'}
              </span>
            ) : null}
          </div>
          <p className="text-xs text-slate-500">
            No forno aparecem primeiro · clique na comanda ou no botão de etapa para avançar.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {canAdicionar && (
            <button
              type="button"
              disabled={turnoEncerrado || aguardandoMontador}
              title={
                aguardandoMontador
                  ? 'A cozinha só abre quando um Montador bater o ponto'
                  : turnoEncerrado
                    ? 'A cozinha está encerrada'
                    : undefined
              }
              onClick={onAdicionarComanda}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar comanda</span>
            </button>
          )}

          {canEncerrarTurno && (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                aria-label="Mais ações"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((prev) => !prev)}
                className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                  menuOpen
                    ? 'bg-slate-100 border-slate-300 text-slate-800'
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-800'
                }`}
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-1.5 w-48 rounded-xl bg-white border border-slate-200 shadow-lg py-1 z-30"
                >
                  {turnoEncerrado ? (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onReabrirCozinha?.();
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <LockOpen className="w-3.5 h-3.5 text-slate-500" />
                      <span>Reabrir cozinha</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onEncerrarCozinha?.();
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2 cursor-pointer"
                    >
                      <PowerOff className="w-3.5 h-3.5" />
                      <span>Encerrar cozinha</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Busca e modo de visualização */}
      <div className="flex items-center gap-2.5 pt-1 border-t border-slate-100">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={busca}
            onChange={(e) => onBuscaChange(e.target.value)}
            placeholder="Buscar comanda ou montador..."
            className="w-full h-10 pl-10 pr-9 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all"
          />
          {busca && (
            <button
              type="button"
              onClick={() => onBuscaChange('')}
              aria-label="Limpar busca"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div
          className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/70 h-10 shrink-0"
          role="group"
          aria-label="Modo de visualização"
        >
          <button
            type="button"
            onClick={() => onViewModeChange('list')}
            aria-pressed={viewMode === 'list'}
            title="Visualização em lista"
            className={`p-1.5 rounded-lg transition-all cursor-pointer ${
              viewMode === 'list'
                ? 'bg-white text-slate-900 shadow-2xs'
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
            className={`p-1.5 rounded-lg transition-all cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
