'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeftRight,
  ArrowUpCircle,
  ArrowDownCircle,
  RefreshCw,
  Download,
  Search,
  User,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { estoqueApi } from '@/features/estoque/apis/estoqueApi';
import type { MovimentacaoEstoqueItem } from '../../types';

function mapMovimentacao(raw: any): MovimentacaoEstoqueItem {
  return {
    id: Number(raw.id),
    insumoId: Number(raw.insumo_id ?? raw.insumoId ?? 0),
    insumoNome: String(raw.insumo_nome ?? raw.insumoNome ?? 'Insumo'),
    insumoCodigo: String(raw.insumo_codigo ?? raw.insumoCodigo ?? ''),
    unidade: String(raw.unidade ?? ''),
    tipo: String(raw.tipo ?? 'entrada'),
    quantidade: Number(raw.quantidade ?? 0),
    saldoAnterior: Number(raw.saldo_anterior ?? raw.saldoAnterior ?? 0),
    saldoNovo: Number(raw.saldo_novo ?? raw.saldoNovo ?? 0),
    origem: String(raw.origem ?? ''),
    motivo: String(raw.motivo ?? ''),
    usuario: String(raw.usuario ?? 'Operador'),
    createdAt: String(raw.created_at ?? raw.createdAt ?? ''),
  };
}

function formatDateTimeBr(iso?: string): string {
  if (!iso) return '-';
  const clean = iso.replace('T', ' ').slice(0, 16);
  const [datePart, timePart] = clean.split(' ');
  if (!datePart || !/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return iso;
  const [y, m, d] = datePart.split('-');
  return `${d}/${m}/${y}${timePart ? ` ${timePart}` : ''}`;
}

export function MovimentacoesEstoquePanel() {
  const [items, setItems] = useState<MovimentacaoEstoqueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState('');
  const [tipoFiltro, setTipoFiltro] = useState<'todos' | 'entrada' | 'saida'>('todos');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');

  const carregar = useCallback(async (showToast = false) => {
    setLoading(true);
    try {
      const data = await estoqueApi.listarMovimentacoesInsumos({ limit: 500 });
      setItems((data || []).map(mapMovimentacao));
      if (showToast) toast.success('Movimentações atualizadas.');
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao carregar movimentações de estoque.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregar(false);
  }, [carregar]);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLocaleLowerCase('pt-BR');
    return items.filter((m) => {
      if (tipoFiltro !== 'todos' && m.tipo !== tipoFiltro) return false;
      const dataDia = m.createdAt.slice(0, 10);
      if (dataInicio && dataDia && dataDia < dataInicio) return false;
      if (dataFim && dataDia && dataDia > dataFim) return false;
      if (
        q &&
        !`${m.insumoCodigo} ${m.insumoNome} ${m.motivo} ${m.origem} ${m.usuario}`
          .toLocaleLowerCase('pt-BR')
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, busca, tipoFiltro, dataInicio, dataFim]);

  const resumo = useMemo(() => {
    const entradas = filtrados.filter((m) => m.tipo === 'entrada').length;
    const saidas = filtrados.filter((m) => m.tipo === 'saida').length;

    const contagemPorInsumo = new Map<string, number>();
    filtrados.forEach((m) => {
      contagemPorInsumo.set(m.insumoNome, (contagemPorInsumo.get(m.insumoNome) || 0) + 1);
    });
    let topInsumo = '-';
    let maxCont = 0;
    contagemPorInsumo.forEach((cnt, nome) => {
      if (cnt > maxCont) {
        maxCont = cnt;
        topInsumo = nome;
      }
    });

    return {
      total: filtrados.length,
      entradas,
      saidas,
      topInsumo: maxCont > 0 ? `${topInsumo} (${maxCont}x)` : '-',
    };
  }, [filtrados]);

  const exportarCsv = () => {
    if (filtrados.length === 0) {
      toast.error('Nenhuma movimentação para exportar.');
      return;
    }
    const header = [
      'ID',
      'Data/Hora',
      'Tipo',
      'Código',
      'Insumo',
      'Quantidade',
      'Unidade',
      'Saldo Anterior',
      'Saldo Novo',
      'Origem',
      'Motivo',
      'Responsável',
    ];
    const rows = filtrados.map((m) => [
      m.id,
      formatDateTimeBr(m.createdAt),
      m.tipo,
      `"${m.insumoCodigo}"`,
      `"${m.insumoNome.replace(/"/g, '""')}"`,
      m.quantidade.toFixed(3),
      m.unidade,
      m.saldoAnterior.toFixed(3),
      m.saldoNovo.toFixed(3),
      `"${m.origem.replace(/"/g, '""')}"`,
      `"${m.motivo.replace(/"/g, '""')}"`,
      `"${m.usuario.replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `movimentacoes-estoque-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV exportado com sucesso.');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="space-y-6"
    >
      {/* Header */}
      <header className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,24,40,0.05)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-sky-50 border border-sky-100 text-sky-600 flex items-center justify-center shrink-0">
            <ArrowLeftRight className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-[21px] font-semibold text-slate-900 tracking-tight">
                Movimentações de Estoque
              </h1>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200">
                REL-EST-02
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Auditoria de entradas, saídas, motivos e responsáveis pelas alterações de saldo.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => carregar(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
          <button
            type="button"
            onClick={exportarCsv}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
        </div>
      </header>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Total de Registros</span>
            <ArrowLeftRight className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{resumo.total}</p>
          <p className="text-[11px] text-slate-500 mt-1">Movimentações filtradas</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Entradas</span>
            <ArrowUpCircle className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 mt-2">{resumo.entradas}</p>
          <p className="text-[11px] text-slate-500 mt-1">Compras e reposições</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Saídas</span>
            <ArrowDownCircle className="w-4 h-4 text-red-500" />
          </div>
          <p className="text-2xl font-bold text-red-600 mt-2">{resumo.saidas}</p>
          <p className="text-[11px] text-slate-500 mt-1">Consumos e baixas</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Insumo Mais Movimentado</span>
            <User className="w-4 h-4 text-sky-500" />
          </div>
          <p className="text-sm font-bold text-slate-900 mt-3 truncate" title={resumo.topInsumo}>
            {resumo.topInsumo}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Maior frequência no filtro</p>
        </div>
      </div>

      {/* Filtros + Tabela */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar insumo, motivo, origem ou responsável..."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-red-500/20"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={tipoFiltro}
              onChange={(e) => setTipoFiltro(e.target.value as 'todos' | 'entrada' | 'saida')}
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700"
            >
              <option value="todos">Todos os tipos</option>
              <option value="entrada">Entradas</option>
              <option value="saida">Saídas</option>
            </select>

            <input
              type="date"
              value={dataInicio}
              onChange={(e) => setDataInicio(e.target.value)}
              title="Data inicial"
              className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
            />
            <span className="text-xs text-slate-400">até</span>
            <input
              type="date"
              value={dataFim}
              onChange={(e) => setDataFim(e.target.value)}
              title="Data final"
              className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center text-slate-500 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-red-600" />
            <span className="text-xs font-semibold">Carregando movimentações...</span>
          </div>
        ) : filtrados.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <ArrowLeftRight className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">Nenhuma movimentação encontrada</p>
            <p className="text-xs text-slate-500">
              Ajuste os filtros ou registre entradas/saídas no Controle de Estoque.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Data / Hora</th>
                  <th className="py-3 px-4">Tipo</th>
                  <th className="py-3 px-4">Insumo</th>
                  <th className="py-3 px-4 text-right">Quantidade</th>
                  <th className="py-3 px-4 text-right">Saldo Ant. → Novo</th>
                  <th className="py-3 px-4">Origem / Motivo</th>
                  <th className="py-3 px-4">Responsável</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtrados.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {formatDateTimeBr(m.createdAt)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {m.tipo === 'entrada' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                          <ArrowUpCircle className="w-3 h-3" />
                          Entrada
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-red-50 text-red-700 border border-red-200/80">
                          <ArrowDownCircle className="w-3 h-3" />
                          Saída
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-900">{m.insumoNome}</span>
                      {m.insumoCodigo && (
                        <span className="ml-2 font-mono text-[10px] text-slate-400">
                          {m.insumoCodigo}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900 whitespace-nowrap">
                      {m.tipo === 'entrada' ? '+' : '-'}
                      {m.quantidade.toLocaleString('pt-BR', { maximumFractionDigits: 3 })} {m.unidade}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-600 whitespace-nowrap">
                      {m.saldoAnterior.toLocaleString('pt-BR', { maximumFractionDigits: 3 })} →{' '}
                      <span className="font-semibold text-slate-900">
                        {m.saldoNovo.toLocaleString('pt-BR', { maximumFractionDigits: 3 })}
                      </span>{' '}
                      {m.unidade}
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate" title={m.motivo || m.origem}>
                      {m.motivo || m.origem || '-'}
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {m.usuario || 'Operador'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </motion.div>
  );
}
