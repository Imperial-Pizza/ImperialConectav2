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
  Clock,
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

const statCardClass =
  'group relative bg-white border border-slate-200/80 hover:border-slate-300/90 rounded-2xl p-4 sm:p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.03)] hover:shadow-[0_4px_12px_-2px_rgba(15,23,42,0.06)] transition-all duration-200 flex flex-col justify-between gap-3 min-h-[116px] sm:min-h-[128px] h-full';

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
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Header Padrão Estoque */}
      <header className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-sky-50 border border-sky-200/70 text-sky-600 flex items-center justify-center shrink-0">
            <ArrowLeftRight className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                Movimentações de Estoque
              </h1>
              <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200/80">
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
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
          <button
            type="button"
            onClick={exportarCsv}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
        </div>
      </header>

      {/* KPIs Padrão EstoqueStats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 items-stretch">
        <div className={statCardClass}>
          <div className="flex items-center justify-between gap-2 min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 truncate">
              Total de Registros
            </span>
            <div className="w-8 h-8 rounded-xl border border-slate-200/80 bg-slate-100/80 text-slate-700 flex items-center justify-center shrink-0">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight tabular-nums">
              {resumo.total}
            </p>
            <p className="text-[11px] font-medium text-slate-500 truncate">
              Movimentações filtradas
            </p>
          </div>
        </div>

        <div className={statCardClass}>
          <div className="flex items-center justify-between gap-2 min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 truncate">
              Entradas
            </span>
            <div className="w-8 h-8 rounded-xl border border-emerald-200/70 bg-emerald-50/80 text-emerald-600 flex items-center justify-center shrink-0">
              <ArrowUpCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-xl sm:text-2xl font-bold text-emerald-700 tracking-tight tabular-nums">
              {resumo.entradas}
            </p>
            <p className="text-[11px] font-medium text-slate-500 truncate">
              Compras e reposições
            </p>
          </div>
        </div>

        <div className={statCardClass}>
          <div className="flex items-center justify-between gap-2 min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 truncate">
              Saídas
            </span>
            <div className="w-8 h-8 rounded-xl border border-red-200/70 bg-red-50/80 text-red-600 flex items-center justify-center shrink-0">
              <ArrowDownCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-xl sm:text-2xl font-bold text-red-600 tracking-tight tabular-nums">
              {resumo.saidas}
            </p>
            <p className="text-[11px] font-medium text-slate-500 truncate">
              Consumos e baixas
            </p>
          </div>
        </div>

        <div className={statCardClass}>
          <div className="flex items-center justify-between gap-2 min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 truncate">
              Mais Movimentado
            </span>
            <div className="w-8 h-8 rounded-xl border border-sky-200/70 bg-sky-50/80 text-sky-600 flex items-center justify-center shrink-0">
              <User className="w-4 h-4" />
            </div>
          </div>
          <div className="space-y-1">
            <p
              className="text-sm sm:text-base font-bold text-slate-900 tracking-tight truncate"
              title={resumo.topInsumo}
            >
              {resumo.topInsumo}
            </p>
            <p className="text-[11px] font-medium text-slate-500 truncate">
              Maior frequência no filtro
            </p>
          </div>
        </div>
      </div>

      {/* Toolbar de Filtros Padrão Estoque */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar insumo, código, motivo ou responsável..."
            className="w-full h-9 pl-10 pr-3 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/20"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={tipoFiltro}
            onChange={(e) => setTipoFiltro(e.target.value as 'todos' | 'entrada' | 'saida')}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-red-500/20 cursor-pointer"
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
            className="h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-red-500/20"
          />
          <span className="text-xs text-slate-400 font-medium">até</span>
          <input
            type="date"
            value={dataFim}
            onChange={(e) => setDataFim(e.target.value)}
            title="Data final"
            className="h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-red-500/20"
          />
        </div>
      </div>

      {/* Lista de Movimentações em cards de linha padrão Estoque */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-black text-slate-900">Histórico de Movimentações</h2>
          <span className="text-xs font-semibold text-slate-500">
            {filtrados.length} registro(s)
          </span>
        </div>

        {loading ? (
          <div className="bg-white border border-slate-200/90 rounded-3xl p-12 flex flex-col items-center justify-center text-slate-500 gap-2 shadow-xs">
            <Loader2 className="w-6 h-6 animate-spin text-red-600" />
            <span className="text-xs font-semibold">Carregando movimentações...</span>
          </div>
        ) : filtrados.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-200 rounded-3xl p-12 text-center space-y-2">
            <ArrowLeftRight className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">Nenhuma movimentação encontrada</p>
            <p className="text-xs text-slate-500">
              Ajuste os filtros ou registre entradas/saídas no Controle de Estoque.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtrados.map((m) => {
              const isEntrada = m.tipo === 'entrada';
              return (
                <article
                  key={m.id}
                  className="bg-white border border-slate-200/90 hover:border-slate-300 rounded-2xl p-4 sm:p-5 shadow-xs hover:shadow-sm transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  {/* Bloco Esquerdo: Ícone + Insumo + Data/Responsável */}
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                        isEntrada
                          ? 'bg-emerald-50 border-emerald-200/80 text-emerald-600'
                          : 'bg-red-50 border-red-200/80 text-red-600'
                      }`}
                    >
                      {isEntrada ? (
                        <ArrowUpCircle className="w-5 h-5" />
                      ) : (
                        <ArrowDownCircle className="w-5 h-5" />
                      )}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-black text-slate-900 truncate">
                          {m.insumoNome}
                        </h3>
                        {m.insumoCodigo && (
                          <span className="px-2 py-0.5 rounded-lg font-mono text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200/80">
                            {m.insumoCodigo}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 flex-wrap text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {formatDateTimeBr(m.createdAt)}
                        </span>
                        <span className="inline-flex items-center gap-1 truncate">
                          <User className="w-3 h-3 text-slate-400" />
                          {m.usuario || 'Operador'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Bloco Direito: Quantidade, Saldo, Motivo e Badge */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5 items-center pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 shrink-0">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Quantidade
                      </span>
                      <span
                        className={`text-xs font-black tabular-nums ${
                          isEntrada ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {isEntrada ? '+' : '-'}
                        {m.quantidade.toLocaleString('pt-BR', { maximumFractionDigits: 3 })}{' '}
                        {m.unidade}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Saldo Ant. → Novo
                      </span>
                      <span className="text-xs font-semibold text-slate-600 tabular-nums whitespace-nowrap">
                        {m.saldoAnterior.toLocaleString('pt-BR', { maximumFractionDigits: 3 })} →{' '}
                        <strong className="text-slate-900">
                          {m.saldoNovo.toLocaleString('pt-BR', { maximumFractionDigits: 3 })}
                        </strong>{' '}
                        {m.unidade}
                      </span>
                    </div>

                    <div className="min-w-[140px] max-w-[220px]">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Origem / Motivo
                      </span>
                      <span
                        className="text-xs font-medium text-slate-700 block truncate"
                        title={m.motivo || m.origem}
                      >
                        {m.motivo || m.origem || '-'}
                      </span>
                    </div>

                    <div className="flex sm:justify-end">
                      {isEntrada ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                          <ArrowUpCircle className="w-3.5 h-3.5" />
                          Entrada
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-red-50 text-red-700 border border-red-200/80">
                          <ArrowDownCircle className="w-3.5 h-3.5" />
                          Saída
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </motion.div>
  );
}
