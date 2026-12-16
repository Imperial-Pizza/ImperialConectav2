import type { Metadata } from 'next';

import RelatoriosPresencaView from '@/features/relatorios/components/RelatoriosPresencaView';

export const metadata: Metadata = {
  title: 'Presença da Equipe | Relatórios | Imperial Pizza',
  description:
    'Relatório diário de presenças, ausências, status de jornada e horários batidos pela equipe.',
};

export default function RelatoriosPresencaPage() {
  return <RelatoriosPresencaView />;
}
