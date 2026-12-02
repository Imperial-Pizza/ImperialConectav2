import type { Metadata } from 'next';
import DepartamentoDetalheView from '@/features/departamentos/components/Detalhe/DepartamentoDetalheView';

export const metadata: Metadata = {
  title: 'Gestão do Departamento | Imperial Pizza',
  description: 'Colaboradores vinculados e módulos do sistema liberados para o departamento.',
};

interface DepartamentoDetalhePageProps {
  params: Promise<{ id: string }>;
}

export default async function DepartamentoDetalhePage({
  params,
}: DepartamentoDetalhePageProps) {
  const { id } = await params;
  return <DepartamentoDetalheView departamentoId={decodeURIComponent(id)} />;
}
