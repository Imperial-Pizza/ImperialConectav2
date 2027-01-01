'use client';

import { AlertTriangle, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { producaoApi } from '@/features/producao/apis/producaoApi';
import type { RelatorioErrosResponse } from '@/features/producao/types';
import { useProducaoReport } from '../../hooks/useProducaoReport';
import {
  downloadCsvFile,
  formatDateBr,
  formatTimeBr,
} from '../../utils/producaoReportHelpers';
import { ProducaoReportShell } from './ProducaoReportShell';

export function ProducaoErrosPanel() {
  const {
    dataInicio,
    dataFim,
    setDataInicio,
    setDataFim,
    setDateRange,
    dados,
    isLoading,
    isRefreshing,
    lastUpdatedAt,
    recarregar,
  } = useProducaoReport<RelatorioErrosResponse>(
    producaoApi.relatorioErros,
    'Erro ao carregar relatório de erros',
  );

  const handleExport = () => {
    if (!dados || dados.itens.length === 0) {
      toast.error('Nenhum erro registrado para exportar.');
      return;
    }
    downloadCsvFile(
      `producao-erros-${dataInicio}-a-${dataFim}.csv`,
      ['Data', 'Hora', 'Comanda', 'Montador', 'Tipo de Erro', 'Descrição'],
      dados.itens.map((it) => [
        formatDateBr(it.dataReferencia),
        formatTimeBr(it.createdAt),
        `#${it.numeroComanda}`,
        it.montadorNome,
        it.tipoErro,
        it.descricao ?? '',
      ]),
    );
    toast.success('CSV exportado com sucesso!');
  };

  return (
    <div className="space-y-5">
      <ProducaoReportShell
        icon={<AlertTriangle className="w-5 h-5" />}
        iconClassName="bg-red-50 text-red-600 border-red-200/70"
        title="Erros & Qualidade da Cozinha"
        subtitle="Incidência por tipo de erro, por montador e histórico detalhado das ocorrências."
        dataInicio={dataInicio}
        dataFim={dataFim}
        onDataInicioChange={setDataInicio}
        onDataFimChange={setDataFim}
        onDateRangeChange={setDateRange}
        onRefresh={recarregar}
        onExport={handleExport}
        isRefreshing={isRefreshing}
        lastUpdatedAt={lastUpdatedAt}
      />

      {dados && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
            <span className="text-[11px] font-bold uppercase text-slate-400">
              Total de Ocorrências
            </span>
            <p className="text-3xl font-black text-red-600 tabular-nums mt-1">
              {dados.totalErros}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-2">
            <span className="text-[11px] font-bold uppercase text-slate-400">
              Principais Tipos
            </span>
            {dados.porTipo.length === 0 ? (
              <p className="text-xs text-slate-400">Sem ocorrências.</p>
            ) : (
              <div className="space-y-1">
                {dados.porTipo.slice(0, 4).map((t) => (
                  <div key={t.tipo} className="flex items-center justify-between text-xs">
                    <span className="text-slate-700 font-medium truncate">{t.tipo}</span>
                    <span className="font-bold text-slate-900 tabular-nums">{t.quantidade}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-2">
            <span className="text-[11px] font-bold uppercase text-slate-400">
              Por Montador
            </span>
            {dados.porMontador.length === 0 ? (
              <p className="text-xs text-slate-400">Sem ocorrências.</p>
            ) : (
              <div className="space-y-1">
                {dados.porMontador.slice(0, 4).map((m) => (
                  <div key={m.montadorNome} className="flex items-center justify-between text-xs">
                    <span className="text-slate-700 font-medium truncate">{m.montadorNome}</span>
                    <span className="font-bold text-red-600 tabular-nums">{m.quantidade}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-slate-400" />
          </div>
        ) : !dados || dados.itens.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Nenhum erro registrado na cozinha neste período.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Data / Hora</th>
                  <th className="py-3 px-3">Comanda</th>
                  <th className="py-3 px-4">Montador</th>
                  <th className="py-3 px-4">Tipo de Erro</th>
                  <th className="py-3 px-4">Descrição</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dados.itens.map((it) => (
                  <tr key={it.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 text-slate-600 tabular-nums whitespace-nowrap">
                      {formatDateBr(it.dataReferencia)} · {formatTimeBr(it.createdAt)}
                    </td>
                    <td className="py-3 px-3 font-bold text-slate-900 tabular-nums">
                      #{it.numeroComanda}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      {it.montadorNome}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-lg bg-red-50 text-red-700 border border-red-200 text-[11px] font-bold">
                        {it.tipoErro}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {it.descricao || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
