'use client';

import { Toaster } from 'react-hot-toast';
import { AppShell } from '@/layouts/AppShell';

import { RelatoriosPanel } from './RelatoriosPanel';

export default function RelatoriosView() {
  return (
    <AppShell activeModule="relatorios">
      <Toaster position="top-right" />

      <div className="w-full pb-20 md:pb-0">
        <RelatoriosPanel />
      </div>
    </AppShell>
  );
}
