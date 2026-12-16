'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3 } from 'lucide-react';
import toast from 'react-hot-toast';

import { RelatoriosToolbar } from './RelatoriosToolbar';
import { RelatoriosCards } from './RelatoriosCards';
import type { RelatorioCatalogoItem } from '../types';

const RELATORIOS_INICIAIS: RelatorioCatalogoItem[] = [
  {
    id: 'estoque-posicao',
    codigo: 'REL-EST-01',
    titulo: 'Posição de Estoque',
    categoria: 'Estoque',
    descricao:
      'Consolidado de insumos ativos, itens críticos abaixo do mínimo e valor total em estoque.',
    tags: ['Insumos', 'Críticos', 'Valoração'],
    disponivelEmBreve: true,
  },
  {
    id: 'estoque-movimentacoes',
    codigo: 'REL-EST-02',
    titulo: 'Movimentações de Estoque',
    categoria: 'Estoque',
    descricao:
      'Histórico de entradas, saídas e ajustes manuais de insumos por período e responsável.',
    tags: ['Entradas', 'Saídas', 'Período'],
    disponivelEmBreve: true,
  },
  {
    id: 'cmv-apuracao',
    codigo: 'REL-CMV-01',
    titulo: 'Apuração de CMV',
    categoria: 'Financeiro',
    descricao:
      'Comparativo de fechamentos de CMV, balanços de inventário e evolução de custos.',
    tags: ['CMV', 'Balanço', 'Fechamentos'],
    disponivelEmBreve: true,
  },
  {
    id: 'ponto-jornada',
    codigo: 'REL-PNT-01',
    titulo: 'Jornada e Batida de Ponto',
    categoria: 'Ponto',
    descricao:
      'Resumo de horas trabalhadas, atrasos, faltas e solicitações de ajuste da equipe.',
    tags: ['Horas', 'Espelho', 'Ajustes'],
    disponivelEmBreve: true,
  },
  {
    id: 'departamentos-equipe',
    codigo: 'REL-DEP-01',
    titulo: 'Equipe por Departamento',
    categoria: 'Departamentos',
    descricao:
      'Distribuição de colaboradores, gestores responsáveis e centros de custo ativos.',
    tags: ['Setores', 'Colaboradores', 'Centros de Custo'],
    disponivelEmBreve: true,
  },
];

export function RelatoriosPanel() {
  const [search, setSearch] = useState('');

  const filteredItems = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('pt-BR');
    if (!query) return RELATORIOS_INICIAIS;

    return RELATORIOS_INICIAIS.filter((item) =>
      [item.titulo, item.codigo, item.categoria, item.descricao, ...item.tags]
        .join(' ')
        .toLocaleLowerCase('pt-BR')
        .includes(query)
    );
  }, [search]);

  const handleSelectRelatorio = (item: RelatorioCatalogoItem) => {
    toast(
      `${item.titulo}: integração com os dados da API será conectada na próxima etapa.`,
      { icon: '📊' }
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <RelatoriosToolbar search={search} onSearchChange={setSearch} />

      {filteredItems.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-12 text-center space-y-2">
          <BarChart3 className="mx-auto h-8 w-8 text-slate-300" />
          <p className="text-sm font-bold text-slate-700">
            Nenhum relatório encontrado
          </p>
          <p className="text-xs text-slate-500">
            Nenhum relatório corresponde aos termos pesquisados.
          </p>
          <button
            type="button"
            onClick={() => setSearch('')}
            className="mt-2 text-xs font-bold text-red-600 hover:underline cursor-pointer"
          >
            Limpar busca
          </button>
        </div>
      ) : (
        <RelatoriosCards
          items={filteredItems}
          onSelectRelatorio={handleSelectRelatorio}
        />
      )}
    </motion.div>
  );
}
