'use client';

import { ArrowLeft, Boxes, Building2, Sparkles, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { DepartamentoDetalheSubModule } from '../../types';

interface DepartamentoDetalheSidebarProps {
  departamentoNome?: string;
  departamentoCodigo?: string;
  active: DepartamentoDetalheSubModule;
  allowedSubModules?: DepartamentoDetalheSubModule[];
  colaboradoresCount: number;
  modulosCount: number;
  onChange: (subModule: DepartamentoDetalheSubModule) => void;
  onBackToList: () => void;
}

const ITEMS: {
  id: DepartamentoDetalheSubModule;
  label: string;
  mobileLabel: string;
  icon: LucideIcon;
  activeIconColor: string;
}[] = [
  {
    id: 'colaboradores',
    label: 'Colaboradores',
    mobileLabel: 'Colaboradores',
    icon: Users,
    activeIconColor: 'text-amber-400',
  },
  {
    id: 'modulos',
    label: 'Módulos do Sistema',
    mobileLabel: 'Módulos',
    icon: Boxes,
    activeIconColor: 'text-emerald-400',
  },
];

export function DepartamentoDetalheSidebar({
  departamentoNome,
  departamentoCodigo,
  active,
  allowedSubModules,
  colaboradoresCount = 0,
  modulosCount = 0,
  onChange,
  onBackToList,
}: DepartamentoDetalheSidebarProps) {
  const visibleItems = allowedSubModules
    ? ITEMS.filter((item) => allowedSubModules.includes(item.id))
    : ITEMS;
  return (
    <>
      {/* =========================================================
          MOBILE BOTTOM NAVIGATION (Estilo App Nativo - igual ao Estoque)
      ========================================================== */}
      <nav
        aria-label="Navegação móvel do departamento"
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_25px_rgba(0,0,0,0.08)] px-3 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-3 items-center w-full max-w-md mx-auto gap-1.5">
          <button
            type="button"
            onClick={onBackToList}
            className="flex flex-col items-center justify-center py-2 px-1 rounded-2xl transition-all cursor-pointer text-slate-500 hover:text-slate-800 font-bold hover:bg-slate-50"
          >
            <ArrowLeft className="w-5 h-5 text-slate-500 stroke-[1.8]" />
            <span className="text-[10px] mt-1 tracking-tight truncate max-w-full text-slate-600 font-medium">
              Setores
            </span>
          </button>

          {visibleItems.map(({ id, mobileLabel, icon: Icon }) => {
            const isActive = active === id;
            const badgeCount = id === 'colaboradores' ? colaboradoresCount : modulosCount;

            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onChange(id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center py-2 px-1 rounded-2xl transition-all cursor-pointer relative ${
                  isActive
                    ? 'bg-red-50 text-red-600 font-black shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 font-bold hover:bg-slate-50'
                }`}
              >
                <div className="relative flex items-center justify-center">
                  <Icon
                    className={`w-5 h-5 ${
                      isActive ? 'text-red-600 stroke-[2.3]' : 'text-slate-500 stroke-[1.8]'
                    }`}
                  />

                  <span className="absolute -top-1 -right-3 min-w-[16px] h-[15px] px-1 rounded-full bg-red-600 text-white text-[9px] font-black flex items-center justify-center ring-2 ring-white">
                    {badgeCount}
                  </span>
                </div>

                <span
                  className={`text-[10px] mt-1 tracking-tight truncate max-w-full ${
                    isActive ? 'text-red-600 font-bold' : 'text-slate-600 font-medium'
                  }`}
                >
                  {mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* =========================================================
          DESKTOP SIDEBAR (Mesmo Layout do EstoqueSidebar)
      ========================================================== */}
      <aside className="hidden md:block w-72 shrink-0 md:sticky md:top-24 self-start z-10">
        <nav
          aria-label="Módulos de gestão do departamento"
          className="bg-white border border-slate-200/80 rounded-3xl p-4 shadow-sm space-y-2 max-h-[calc(100vh-7rem)] overflow-y-auto"
        >
          {/* Botão de Voltar para Todos os Departamentos */}
          <button
            type="button"
            onClick={onBackToList}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 transition-all cursor-pointer border border-slate-200/70"
          >
            <ArrowLeft className="w-4 h-4 text-red-600 shrink-0" />
            <span className="truncate">Voltar aos Departamentos</span>
          </button>

          {/* Identificação do Departamento Atual */}
          {departamentoNome && (
            <div className="px-3.5 py-3 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-slate-900 to-slate-800 text-amber-400 flex items-center justify-center shrink-0 shadow-2xs">
                <Building2 className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-black text-slate-900 truncate">
                  {departamentoNome}
                </p>
                {departamentoCodigo && (
                  <span className="font-mono text-[10px] font-bold text-slate-500">
                    Setor: {departamentoCodigo}
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="px-3 pt-2 pb-1 text-[10px] font-black uppercase tracking-widest text-slate-400">
            Módulos de Gestão
          </div>

          {visibleItems.map(({ id, label, icon: Icon, activeIconColor }) => {
            const isActive = active === id;
            const badgeCount = id === 'colaboradores' ? colaboradoresCount : modulosCount;

            return (
              <button
                key={id}
                type="button"
                onClick={() => onChange(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-slate-900 to-slate-800 text-white shadow-md shadow-slate-900/10'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? activeIconColor : 'text-slate-500'}`} />
                  <span>{label}</span>
                </div>

                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black tracking-tight ${
                    isActive
                      ? 'bg-white/15 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {badgeCount}
                </span>
              </button>
            );
          })}

          <div className="pt-4 border-t border-slate-100 px-3">
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/60 space-y-2">
              <div className="flex items-center gap-2 text-slate-700 font-bold text-xs">
                <Sparkles className="w-3.5 h-3.5 text-red-600" />
                <span>Dica Imperial</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Alterne no menu acima entre os colaboradores alocados neste setor e os módulos do sistema liberados para o departamento.
              </p>
            </div>
          </div>
        </nav>
      </aside>
    </>
  );
}
