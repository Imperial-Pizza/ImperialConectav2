import type { Metadata } from 'next';

import TotemKioskView from '@/features/ponto/components/Totem/TotemKioskView';

export const metadata: Metadata = {
  title: 'Totem de Ponto (PIN / QR Code) | Imperial Pizza',
  description:
    'Terminal rápido para registro de ponto dos colaboradores na loja via PIN numérico ou Crachá QR Code.',
};

export default function TotemPontoPage() {
  return <TotemKioskView />;
}
