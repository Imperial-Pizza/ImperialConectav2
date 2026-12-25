import type { Metadata } from 'next';

import TotemKioskView from '@/features/ponto/components/Totem/TotemKioskView';

export const metadata: Metadata = {
  title: 'Totem de Ponto | Imperial Pizza',
  description:
    'Terminal rápido para registro de ponto dos colaboradores na loja via CPF.',
};

export default function TotemPontoPage() {
  return <TotemKioskView />;
}
