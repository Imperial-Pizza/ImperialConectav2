'use client';

import { Toaster } from 'react-hot-toast';
import { AppShell } from '@/layouts/AppShell';

import { DepartamentosPanel } from './DepartamentosPanel';
import { useDepartamentos } from '../hooks/useDepartamentos';

export default function DepartamentosView() {
  const departamentos = useDepartamentos();

  return (
    <AppShell activeModule="departamentos">
      <Toaster position="top-right" />

      <div className="w-full pb-20 md:pb-0">
        <DepartamentosPanel departamentos={departamentos} />
      </div>
    </AppShell>
  );
}

