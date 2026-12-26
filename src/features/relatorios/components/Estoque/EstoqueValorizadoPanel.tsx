'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Package,
  RefreshCw,
  Download,
  Search,
  AlertTriangle,
  DollarSign,
  Layers,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { useRouter } from 'next/navigation';
import type { UseEstoqueReturn } from '@/features/estoque/hooks/useEstoque';
import { formatCurrency, formatPercent } from '@/features/estoque/utils/format';

interface EstoqueValorizadoPanelProps {
  estoque: UseEstoqueReturn;
}

type CurvaAbc = 'A' | 'B' | 'C';

interface InsumoValorizado {
  id: number;
  codigo: string;
  nome: string;
  categoria: string;
  unidade: string;
  qtd: number;
  min: number;
  custoUnitario: number;
  valorTotal: number;
  percentualTotal: number;
  percentualAcumulado: number;
  curva: CurvaAbc;
  statusEstoque: 'zerado' | 'baixo' | 'normal';
}

export function EstoqueValorizadoPanel({ estoque }: EstoqueValorizadoPanelProps) {
  const router = useRouter();
  const { items, isLoading } = estoque;

  const [busca, setBusca] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('todos');
  const [curvaFiltro, setCurvaFiltro] = useState<'todos' | CurvaAbc>('todos');
  const [apenasCriticos, setApenasCriticos] = useState(false);

  const categorias = useMemo(() => {
    const set = new Set<string>();
    items.forEach((i) => {
      if (i.categoria) set.add(i.categoria);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [items]);

  const dadosCalculados = useMemo(() => {
    const valorTotalGeral = items.reduce(
      (acc, i) => acc + Math.max(0, i.qtd) * Math.max(0, i.custoUnitario),
      0
    );

    const ordenados = [...items]
      .map((i) => {
        const valorTotal = Math.max(0, i.qtd) * Math.max(0, i.custoUnitario);
        const statusEstoque: 'zerado' | 'baixo' | 'normal' =
          i.qtd <= 0 ? 'zerado' : i.qtd <= i.min ? 'baixo' : 'normal';
        return {
          id: i.id,
          codigo: i.codigo,
          nome: i.nome,
          categoria: i.categoria || 'Sem categoria',
          unidade: i.unidade,
          qtd: i.qtd,
          min: i.min,
          custoUnitario: i.custoUnitario,
          valorTotal,
          statusEstoque,
        };
      })
      .sort((a, b) => b.valorTotal - a.valorTotal);

    let acumulado = 0;
    const enriquecidos: InsumoValorizado[] = ordenados.map((item) => {
      const pct = valorTotalGeral > 0 ? (item.valorTotal / valorTotalGeral) * 100 : 0;
      const acumuladoAnterior = acumulado;
      acumulado += pct;
      const curva: CurvaAbc =
        item.valorTotal === 0
          ? 'C'
          : acumuladoAnterior < 80
            ? 'A'
            : acumuladoAnterior < 95
              ? 'B'
              : 'C';
      return {
        ...item,
        percentualTotal: pct,
        percentualAcumulado: acumulado,
        curva,
      };
    });

    // Agrupamento por categoria
    const mapaCategorias = new Map<string, { categoria: string; valor: number; itens: number }>();
    enriquecidos.forEach((item) => {
      const atual = mapaCategorias.get(item.categoria) || {
        categoria: item.categoria,
        valor: 0,
        itens: 0,
      };
      atual.valor += item.valorTotal;
      atual.itens += 1;
      mapaCategorias.set(item.categoria, atual);
    });

    const porCategoria = Array.from(mapaCategorias.values()).sort((a, b) => b.valor - a.valor);

    return {
      valorTotalGeral,
      enriquecidos,
      porCategoria,
      itensCurvaA: enriquecidos.filter((i) => i.curva === 'A').length,
      itensCriticos: enriquecidos.filter((i) => i.statusEstoque !== 'normal').length,
      itensZerados: enriquecidos.filter((i) => i.statusEstoque === 'zerado').length,
    };
  }, [items]);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLocaleLowerCase('pt-BR');
    return dadosCalculados.enriquecidos.filter((item) => {
      if (categoriaFiltro !== 'todos' && item.categoria !== categoriaFiltro) return false;
      if (curvaFiltro !== 'todos' && item.curva !== curvaFiltro) return false;
      if (apenasCriticos && item.statusEstoque === 'normal') return false;
      if (
        q &&
        !`${item.codigo} ${item.nome} ${item.categoria}`
          .toLocaleLowerCase('pt-BR')
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [dadosCalculados.enriquecidos, busca, categoriaFiltro, curvaFiltro, apenasCriticos]);

  const exportarCsv = () => {
    if (filtrados.length === 0) {
      toast.error('Nenhum insumo para exportar.');
      return;
    }
    const header = [
      'Código',
      'Insumo',
      'Categoria',
      'Unidade',
      'Qtd Atual',
      'Estoque Mínimo',
      'Custo Unitário (R$)',
      'Valor Total (R$)',
      '% do Total',
      'Curva ABC',
      'Status',
    ];
    const rows = filtrados.map((i) => [
      `"${i.codigo}"`,
      `"${i.nome.replace(/"/g, '""')}"`,
      `"${i.categoria.replace(/"/g, '""')}"`,
      i.unidade,
      i.qtd.toFixed(3),
      i.min.toFixed(3),
      i.custoUnitario.toFixed(2),
      i.valorTotal.toFixed(2),
      i.percentualTotal.toFixed(2),
      i.curva,
      i.statusEstoque,
    ]);
    const csv = [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `estoque-valorizado-${new Date().toISOString().slice(0, 10)}.csv`;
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
          <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-[21px] font-semibold text-slate-900 tracking-tight">
                Posição de Estoque Valorizado
              </h1>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200">
                REL-EST-01
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Capital imobilizado por insumo e categoria, classificação Curva ABC e alertas de reposição.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              router.refresh();
              toast.success('Posição de estoque atualizada.');
            }}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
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
            <span>Valor Total em Estoque</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">
            {formatCurrency(dadosCalculados.valorTotalGeral)}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {items.length} insumos cadastrados
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Itens Curva A (80%)</span>
            <Layers className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">
            {dadosCalculados.itensCurvaA}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Concentram maior valor financeiro
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Abaixo do Mínimo / Zerados</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-amber-700 mt-2">
            {dadosCalculados.itensCriticos}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {dadosCalculados.itensZerados} com saldo zerado
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Categorias Ativas</span>
            <CheckCircle2 className="w-4 h-4 text-slate-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">
            {dadosCalculados.porCategoria.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Grupos de insumos valorizados
          </p>
        </div>
      </div>

      {/* Distribuição por Categoria */}
      {dadosCalculados.porCategoria.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-3">
          <h2 className="text-sm font-bold text-slate-900">
            Valor em Estoque por Categoria
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {dadosCalculados.porCategoria.map((cat) => {
              const pct =
                dadosCalculados.valorTotalGeral > 0
                  ? (cat.valor / dadosCalculados.valorTotalGeral) * 100
                  : 0;
              return (
                <div key={cat.categoria} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">
                      {cat.categoria}{' '}
                      <span className="text-slate-400 font-normal">({cat.itens} itens)</span>
                    </span>
                    <span className="font-bold text-slate-900">
                      {formatCurrency(cat.valor)} ({formatPercent(pct)})
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all"
                      style={{ width: `${Math.min(100, Math.max(2, pct))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Filtros + Tabela */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por código, nome ou categoria..."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-red-500/20"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={categoriaFiltro}
              onChange={(e) => setCategoriaFiltro(e.target.value)}
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700"
            >
              <option value="todos">Todas as categorias</option>
              {categorias.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={curvaFiltro}
              onChange={(e) => setCurvaFiltro(e.target.value as 'todos' | CurvaAbc)}
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700"
            >
              <option value="todos">Curva ABC: Todas</option>
              <option value="A">Curva A (80%)</option>
              <option value="B">Curva B (15%)</option>
              <option value="C">Curva C (5%)</option>
            </select>

            <label className="inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={apenasCriticos}
                onChange={(e) => setApenasCriticos(e.target.checked)}
                className="rounded border-slate-300 text-red-600 focus:ring-red-500"
              />
              Apenas críticos / zerados
            </label>
          </div>
        </div>

        {isLoading && items.length === 0 ? (
          <div className="p-12 flex flex-col items-center justify-center text-slate-500 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-red-600" />
            <span className="text-xs font-semibold">Carregando posição de estoque...</span>
          </div>
        ) : filtrados.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Package className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">Nenhum insumo encontrado</p>
            <p className="text-xs text-slate-500">
              Ajuste os filtros ou cadastre insumos no Controle de Estoque.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Código</th>
                  <th className="py-3 px-4">Insumo</th>
                  <th className="py-3 px-4">Categoria</th>
                  <th className="py-3 px-4 text-right">Saldo Atual</th>
                  <th className="py-3 px-4 text-right">Mínimo</th>
                  <th className="py-3 px-4 text-right">Custo Unit.</th>
                  <th className="py-3 px-4 text-right">Valor Total</th>
                  <th className="py-3 px-4 text-right">% Total</th>
                  <th className="py-3 px-4 text-center">Curva</th>
                  <th className="py-3 px-4">Situação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtrados.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-mono text-[11px] font-semibold text-slate-600">
                      {item.codigo}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{item.nome}</td>
                    <td className="py-3 px-4 text-slate-600">{item.categoria}</td>
                    <td className="py-3 px-4 text-right font-semibold text-slate-800 whitespace-nowrap">
                      {item.qtd.toLocaleString('pt-BR', { maximumFractionDigits: 3 })} {item.unidade}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-500 whitespace-nowrap">
                      {item.min.toLocaleString('pt-BR', { maximumFractionDigits: 3 })} {item.unidade}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-600 whitespace-nowrap">
                      {formatCurrency(item.custoUnitario)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900 whitespace-nowrap">
                      {formatCurrency(item.valorTotal)}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-600 whitespace-nowrap">
                      {formatPercent(item.percentualTotal)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex items-center justify-center w-6 h-6 rounded-md text-[11px] font-bold ${
                          item.curva === 'A'
                            ? 'bg-indigo-100 text-indigo-700'
                            : item.curva === 'B'
                              ? 'bg-sky-100 text-sky-700'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {item.curva}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {item.statusEstoque === 'zerado' ? (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-red-50 text-red-700 border border-red-200/80">
                          Zerado
                        </span>
                      ) : item.statusEstoque === 'baixo' ? (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200/80">
                          Abaixo do Mín.
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                          Normal
                        </span>
                      )}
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
