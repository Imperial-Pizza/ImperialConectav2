import type { Metadata } from 'next';

import PontoView from '@/features/ponto/components/PontoView';

export const metadata: Metadata = {
  title: 'Batida de Ponto | Imperial Pizza',
  description:
    'Controle de jornada, batida de ponto web, espelho mensal e gestão da equipe.',
};

export default function PontoPage() {
  return <PontoView />;
}
