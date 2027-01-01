'use client';

import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Toaster } from 'react-hot-toast';
import { AppShell } from '@/layouts/AppShell';

interface RelatorioSubpageShellProps {
  children: ReactNode;
}

export function RelatorioSubpageShell({ children }: RelatorioSubpageShellProps) {
  const router = useRouter();

  return (
    <AppShell activeModule="relatorios">
      <Toaster position="top-right" />

      <div className="w-full space-y-4 pb-20 md:pb-0">
        <div>
          <button
            type="button"
            onClick={() => router.push('/relatorios')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/90 text-xs font-bold text-slate-700 hover:text-slate-900 shadow-2xs transition-all cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar para Relatórios</span>
          </button>
        </div>

        {children}
      </div>
    </AppShell>
  );
}
