'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Boxes,
  Check,
  Loader2,
  RefreshCw,
  Save,
  Users,
} from 'lucide-react';
import { DepartamentoHeaderStats } from './DepartamentoHeaderStats';
import type { DepartamentoDetalhe, ModuloSistema } from '../../types';

interface ModulosPanelProps {
  departamento: DepartamentoDetalhe;
  catalogoModulos: ModuloSistema[];
  canManageModulos: boolean;
  isSavingModulos: boolean;
  isSyncingModulos: boolean;
  onSaveModulos: (modulosSlugs: string[]) => Promise<void>;
  onSyncModulos: () => Promise<void>;
  onNavigateToColaboradores: () => void;
}

export function ModulosPanel({
  departamento,
  catalogoModulos,
  canManageModulos,
  isSavingModulos,
  isSyncingModulos,
  onSaveModulos,
  onSyncModulos,
  onNavigateToColaboradores,
}: ModulosPanelProps) {
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);

  useEffect(() => {
    setSelectedSlugs((departamento.modulos || []).map((m) => m.slug));
  }, [departamento.id, departamento.modulos]);

  const modulosVinculados = departamento.modulos || [];
  const listaModulosDisponiveis =
    catalogoModulos.length > 0 ? catalogoModulos : modulosVinculados;

  const toggleModulo = (slug: string) => {
    if (!canManageModulos) return;
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* 4 Cards de KPI no topo */}
      <DepartamentoHeaderStats departamento={departamento} />

      {/* Toolbar de Módulos do Sistema */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-xs space-y-4 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight leading-tight">
                {departamento.nome} — Módulos do Sistema
              </h1>
              <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                {departamento.codigo}
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-500 font-medium mt-0.5 sm:mt-1">
              Selecione quais módulos do sistema pertencem a este departamento e salve no banco de dados
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            <button
              type="button"
              onClick={onNavigateToColaboradores}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-bold transition-all cursor-pointer"
            >
              <Users className="w-4 h-4" />
              <span>Ver Colaboradores ({departamento.colaboradoresCount})</span>
            </button>

            {canManageModulos && (
              <>
                <button
                  type="button"
                  onClick={onSyncModulos}
                  disabled={isSyncingModulos}
                  className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold transition-all cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingModulos ? 'animate-spin' : ''}`} />
                  <span>{isSyncingModulos ? 'Sincronizando...' : 'Sincronizar Catálogo'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSaveModulos(selectedSlugs)}
                  disabled={isSavingModulos}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-bold transition-all shadow-sm shadow-red-600/20 cursor-pointer"
                >
                  {isSavingModulos ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>{isSavingModulos ? 'Salvando...' : 'Salvar Módulos'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Grid de Cards dos Módulos do Sistema */}
      {listaModulosDisponiveis.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-12 text-center space-y-2">
          <Boxes className="mx-auto h-8 w-8 text-slate-300" />
          <p className="text-sm font-bold text-slate-700">
            Nenhum módulo registrado no banco de dados
          </p>
          <p className="text-xs text-slate-500">
            Clique em &ldquo;Sincronizar Catálogo&rdquo; acima para registrar os módulos ativos do sistema.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {listaModulosDisponiveis.map((mod) => {
            const checked = selectedSlugs.includes(mod.slug);
            return (
              <button
                key={mod.slug}
                type="button"
                disabled={!canManageModulos}
                onClick={() => toggleModulo(mod.slug)}
                className={`text-left p-5 rounded-3xl border transition-all flex items-start gap-3.5 bg-white shadow-xs ${
                  checked
                    ? 'border-red-300 bg-red-50/40 ring-1 ring-red-500/15 shadow-sm'
                    : 'border-slate-200/90 hover:border-slate-300 hover:shadow-md'
                } ${canManageModulos ? 'cursor-pointer' : 'cursor-default'}`}
              >
                <div
                  className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                    checked
                      ? 'bg-red-600 border-red-600 text-white shadow-xs'
                      : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  {checked && <Check className="w-4 h-4 stroke-[3]" />}
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black text-slate-900 truncate">
                      {mod.nome}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase shrink-0 ${
                        mod.status === 'ativo'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : mod.status === 'em_breve'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {mod.status === 'ativo'
                        ? 'Ativo'
                        : mod.status === 'em_breve'
                          ? 'Em Breve'
                          : 'Inativo'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
                    {mod.descricao || mod.rota}
                  </p>

                  <span className="inline-block font-mono text-[11px] font-semibold text-slate-400 pt-1">
                    {mod.rota}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
