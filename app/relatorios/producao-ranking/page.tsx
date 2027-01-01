import { RelatorioSubpageShell } from '@/features/relatorios/components/RelatorioSubpageShell';
import { ProducaoRankingPanel } from '@/features/relatorios/components/Producao/ProducaoRankingPanel';

export default function ProducaoRankingPage() {
  return (
    <RelatorioSubpageShell>
      <ProducaoRankingPanel />
    </RelatorioSubpageShell>
  );
}
