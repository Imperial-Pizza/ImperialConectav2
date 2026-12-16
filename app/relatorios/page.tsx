import type { Metadata } from 'next';

import RelatoriosView from '@/features/relatorios/components/RelatoriosView';

export const metadata: Metadata = {
  title: 'Relatórios | Imperial Pizza',
  description:
    'Central de relatórios gerenciais, indicadores operacionais e exportação de dados.',
};

export default function RelatoriosPage() {
  return <RelatoriosView />;
}
