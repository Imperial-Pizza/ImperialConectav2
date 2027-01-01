'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, BarChart3, ShieldAlert } from 'lucide-react';

import { usePermissaoPagina } from '@/features/departamentos/hooks/usePermissaoPagina';
import { RelatoriosToolbar } from './RelatoriosToolbar';
import { RelatoriosCards } from './RelatoriosCards';
import type { RelatorioCatalogoItem } from '../types';

const RELATORIO_TO_SLUG: Record<string, string> = {
  'cmv-apuracao': 'relatorios:cmv',
  'cmv-historico': 'relatorios:cmv-historico',
  'estoque-valorizado': 'relatorios:estoque-valorizado',
  'estoque-movimentacoes': 'relatorios:movimentacoes',
  'presenca-equipe': 'relatorios:presenca',
  'producao-ranking': 'relatorios:producao-ranking',
};

const RELATORIOS_INICIAIS: RelatorioCatalogoItem[] = [
  {
    id: 'cmv-apuracao',
    codigo: 'REL-CMV-01',
    titulo: 'Apuração de CMV',
    categoria: 'Financeiro',
    descricao:
      'Cálculo de CMV Global, DRE operacional, apuração consolidada do período e margem de contribuição.',
    tags: ['CMV'],
  },
  {
    id: 'cmv-historico',
    codigo: 'REL-CMV-02',
    titulo: 'Histórico de Fechamentos de CMV',
    categoria: 'Financeiro',
    descricao:
      'Evolução do CMV% ao longo dos fechamentos oficiais, gráfico de tendência e comparação com a meta.',
    tags: ['CMV', 'Histórico'],
  },
  {
    id: 'estoque-valorizado',
    codigo: 'REL-EST-01',
    titulo: 'Posição de Estoque Valorizado',
    categoria: 'Estoque',
    descricao:
      'Valor total em R$ por insumo e categoria, classificação Curva ABC e alertas de itens críticos ou zerados.',
    tags: ['Curva ABC', 'Valorizado'],
  },
  {
    id: 'estoque-movimentacoes',
    codigo: 'REL-EST-02',
    titulo: 'Movimentações de Estoque',
    categoria: 'Estoque',
    descricao:
      'Histórico de entradas e saídas por período, saldo anterior/novo, motivos e responsável pelo registro.',
    tags: ['Entradas', 'Saídas'],
  },
  {
    id: 'presenca-equipe',
    codigo: 'REL-PNT-01',
    titulo: 'Presença da Equipe',
    categoria: 'Ponto',
    descricao:
      'Acompanhamento diário de presenças, ausências, status de jornada e horários batidos pela equipe.',
    tags: ['Presença Diária'],
  },
  {
    id: 'producao-ranking',
    codigo: 'REL-PRD-01',
    titulo: 'Produção & Ranking da Cozinha',
    categoria: 'Produção',
    descricao:
      'Ranking de montadores por comandas, pizzas equivalentes, pontos de produção e mix de produtos especiais.',
    tags: ['Ranking', 'Montadores'],
  },
];

export function RelatoriosPanel() {
  const router = useRouter();
  const { can, canViewModulo } = usePermissaoPagina();
  const [search, setSearch] = useState('');

  const authorizedItems = useMemo(() => {
    return RELATORIOS_INICIAIS.filter((item) =>
      can('view', RELATORIO_TO_SLUG[item.id])
    );
  }, [can]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('pt-BR');
    if (!query) return authorizedItems;

    return authorizedItems.filter((item) =>
      [item.titulo, item.codigo, item.categoria, item.descricao, ...item.tags]
        .join(' ')
        .toLocaleLowerCase('pt-BR')
        .includes(query)
    );
  }, [search, authorizedItems]);

  const handleSelectRelatorio = (item: RelatorioCatalogoItem) => {
    const rotas: Record<string, string> = {
      'cmv-apuracao': '/relatorios/cmv',
      'cmv-historico': '/relatorios/cmv-historico',
      'estoque-valorizado': '/relatorios/estoque-valorizado',
      'estoque-movimentacoes': '/relatorios/movimentacoes',
      'presenca-equipe': '/relatorios/presenca',
      'producao-ranking': '/relatorios/producao-ranking',
    };
    const rota = rotas[item.id];
    if (rota) router.push(rota);
  };

  if (!canViewModulo('relatorios') || authorizedItems.length === 0) {
    return (
      <div className="max-w-lg mx-auto my-12 bg-white border border-slate-200 rounded-3xl p-8 text-center shadow-xs space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto border border-red-100">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-black text-slate-900">Acesso Restrito</h2>
        <p className="text-sm text-slate-500">
          Você não possui permissão para visualizar relatórios gerenciais.
        </p>
        <button
          type="button"
          onClick={() => router.push('/dashboard')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar ao Hub Central
        </button>
      </div>
    );
  }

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
