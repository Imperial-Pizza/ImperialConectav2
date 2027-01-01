import { RelatorioSubpageShell } from '@/features/relatorios/components/RelatorioSubpageShell';
import { ProducaoErrosPanel } from '@/features/relatorios/components/Producao/ProducaoErrosPanel';

export default function ProducaoErrosPage() {
  return (
    <RelatorioSubpageShell>
      <ProducaoErrosPanel />
    </RelatorioSubpageShell>
  );
}
