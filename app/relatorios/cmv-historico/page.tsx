import type { Metadata } from 'next';

import RelatoriosHistoricoCmvView from '@/features/relatorios/components/RelatoriosHistoricoCmvView';

export const metadata: Metadata = {
  title: 'Histórico de Fechamentos de CMV | Relatórios | Imperial Pizza',
  description:
    'Evolução mensal dos fechamentos oficiais de CMV, margem e comparação com a meta.',
};

export default function RelatoriosHistoricoCmvPage() {
  return <RelatoriosHistoricoCmvView />;
}
