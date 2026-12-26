import type { Metadata } from 'next';

import RelatoriosEstoqueValorizadoView from '@/features/relatorios/components/RelatoriosEstoqueValorizadoView';

export const metadata: Metadata = {
  title: 'Posição de Estoque Valorizado | Relatórios | Imperial Pizza',
  description:
    'Capital imobilizado em estoque por insumo e categoria, Curva ABC e itens abaixo do mínimo.',
};

export default function RelatoriosEstoqueValorizadoPage() {
  return <RelatoriosEstoqueValorizadoView />;
}
