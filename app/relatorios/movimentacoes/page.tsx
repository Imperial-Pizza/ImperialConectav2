import type { Metadata } from 'next';

import RelatoriosMovimentacoesView from '@/features/relatorios/components/RelatoriosMovimentacoesView';

export const metadata: Metadata = {
  title: 'Movimentações de Estoque | Relatórios | Imperial Pizza',
  description:
    'Auditoria de entradas, saídas, saldos e responsáveis por movimentação no estoque.',
};

export default function RelatoriosMovimentacoesPage() {
  return <RelatoriosMovimentacoesView />;
}
