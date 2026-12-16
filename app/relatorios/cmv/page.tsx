import type { Metadata } from 'next';

import RelatoriosCmvView from '@/features/relatorios/components/RelatoriosCmvView';

export const metadata: Metadata = {
  title: 'Apuração de CMV | Relatórios | Imperial Pizza',
  description:
    'Cálculo de CMV Global, DRE operacional e apuração consolidada do período.',
};

export default function RelatoriosCmvPage() {
  return <RelatoriosCmvView />;
}
