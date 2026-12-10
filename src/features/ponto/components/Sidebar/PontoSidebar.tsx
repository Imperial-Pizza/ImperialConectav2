'use client';

import Link from 'next/link';
import {
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  Fingerprint,
  QrCode,
  Tablet,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { PontoSubModule } from '../../types';

interface PontoSidebarProps {
  active: PontoSubModule;
  allowedSubModules: PontoSubModule[];
  pendingAjustesCount?: number;
  isAdministrativo?: boolean;
  onChange: (sub: PontoSubModule) => void;
}

const ITEMS: {
  id: PontoSubModule;
  label: string;
  mobileLabel: string;
  icon: LucideIcon;
  activeIconColor: string;
  adminOnly?: boolean;
}[] = [
  {
    id: 'registrar',
    label: 'Bater Meu Ponto',
    mobileLabel: 'Meu Ponto',
    icon: Fingerprint,
    activeIconColor: 'text-emerald-400',
  },
  {
    id: 'meu-espelho',
    label: 'Meu Espelho & Ajustes',
    mobileLabel: 'Espelho',
    icon: CalendarClock,
    activeIconColor: 'text-amber-400',
  },
  {
    id: 'equipe',
    label: 'Equipe Online (ADM)',
    mobileLabel: 'Equipe',
    icon: Users,
    activeIconColor: 'text-emerald-400',
    adminOnly: true,
  },
  {
    id: 'espelho-equipe',
    label: 'Espelho Geral (ADM)',
    mobileLabel: 'Folha',
    icon: FileSpreadsheet,
    activeIconColor: 'text-purple-400',
    adminOnly: true,
  },
  {
    id: 'ajustes',
    label: 'Aprovar Ajustes (ADM)',
    mobileLabel: 'Ajustes',
    icon: CheckCircle2,
    activeIconColor: 'text-red-400',
    adminOnly: true,
  },
  {
    id: 'credenciais',
    label: 'Totem PIN & QR (ADM)',
    mobileLabel: 'PIN/QR',
    icon: QrCode,
    activeIconColor: 'text-teal-400',
    adminOnly: true,
  },
];

export function PontoSidebar({
  active,
  allowedSubModules,
  pendingAjustesCount = 0,
  isAdministrativo = false,
  onChange,
}: PontoSidebarProps) {
  const visibleItems = ITEMS.filter((item) =>
    allowedSubModules.includes(item.id)
  );

  return (
    <>
      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Navegação móvel do módulo de ponto"
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_25px_rgba(0,0,0,0.08)] px-2 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]"
      >
        <div
          className="grid items-center w-full max-w-lg mx-auto gap-1"
          style={{
            gridTemplateColumns: `repeat(${Math.max(
              1,
              Math.min(visibleItems.length, 6)
            )}, minmax(0, 1fr))`,
          }}
        >
          {visibleItems.map(({ id, mobileLabel, icon: Icon }) => {
            const isActive = active === id;
            const showBadge = id === 'ajustes' && pendingAjustesCount > 0;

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
                      isActive
                        ? 'text-red-600 stroke-[2.3]'
                        : 'text-slate-500 stroke-[1.8]'
                    }`}
                  />
                  {showBadge && (
                    <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-red-600 text-white text-[9px] font-black flex items-center justify-center ring-2 ring-white">
                      {pendingAjustesCount}
                    </span>
                  )}
                </div>

                <span
                  className={`text-[10px] mt-1 tracking-tight truncate max-w-full ${
                    isActive
                      ? 'text-red-600 font-bold'
                      : 'text-slate-600 font-medium'
                  }`}
                >
                  {mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-72 shrink-0 md:sticky md:top-24 self-start z-10">
        <nav
          aria-label="Módulos de batida de ponto"
          className="bg-white border border-slate-200/80 rounded-3xl p-4 shadow-sm space-y-2 max-h-[calc(100vh-7rem)] overflow-y-auto"
        >
          <div className="px-3 py-2 text-[10px] font-black uppercase tracking-widest text-slate-400">
            Meu Ponto
          </div>

          {visibleItems
            .filter((i) => !i.adminOnly)
            .map(({ id, label, icon: Icon, activeIconColor }) => {
              const isActive = active === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChange(id)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-slate-900 to-slate-800 text-white shadow-md shadow-slate-900/10'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 ${
                        isActive ? activeIconColor : 'text-slate-500'
                      }`}
                    />
                    <span>{label}</span>
                  </div>
                </button>
              );
            })}

          {visibleItems.some((i) => i.adminOnly) && (
            <>
              <div className="pt-3 px-3 pb-1 text-[10px] font-black uppercase tracking-widest text-slate-400 border-t border-slate-100">
                Administrativo (ADM-01)
              </div>

              {visibleItems
                .filter((i) => i.adminOnly)
                .map(({ id, label, icon: Icon, activeIconColor }) => {
                  const isActive = active === id;
                  const showBadge = id === 'ajustes' && pendingAjustesCount > 0;

                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChange(id)}
                      className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                        isActive
                          ? 'bg-gradient-to-r from-slate-900 to-slate-800 text-white shadow-md shadow-slate-900/10'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon
                          className={`w-4 h-4 ${
                            isActive ? activeIconColor : 'text-slate-500'
                          }`}
                        />
                        <span>{label}</span>
                      </div>

                      {showBadge && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black tracking-tight ${
                            isActive
                              ? 'bg-red-500 text-white shadow-xs'
                              : 'bg-red-100 text-red-600'
                          }`}
                        >
                          {pendingAjustesCount}
                        </span>
                      )}
                    </button>
                  );
                })}
            </>
          )}

          {/* Atalho direto para o Modo Totem / Tablet da Loja */}
          <div className="pt-4 border-t border-slate-100 px-2">
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-4 text-white space-y-3 shadow-md">
              <div className="flex items-center gap-2 font-black text-xs">
                <Tablet className="w-4 h-4 text-emerald-400" />
                <span>Totem Tablet da Loja</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                {isAdministrativo
                  ? 'Abra a tela dedicada para o tablet da loja onde a equipe bate o ponto via PIN ou QR Code sem login.'
                  : 'Na loja você também pode bater o ponto rápido pelo PIN ou QR Code no tablet.'}
              </p>
              <Link
                href="/ponto/totem"
                target="_blank"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black transition-all shadow-sm"
              >
                <span>Abrir Modo Totem</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </nav>
      </aside>
    </>
  );
}
