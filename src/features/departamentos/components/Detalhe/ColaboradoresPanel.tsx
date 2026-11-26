'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Boxes,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { DepartamentoHeaderStats } from './DepartamentoHeaderStats';
import type { DepartamentoDetalhe } from '../../types';

interface ColaboradoresPanelProps {
  departamento: DepartamentoDetalhe;
  onNavigateToModulos: () => void;
}

export function ColaboradoresPanel({
  departamento,
  onNavigateToModulos,
}: ColaboradoresPanelProps) {
  const [search, setSearch] = useState('');

  const pessoas = departamento.pessoas || [];

  const filteredPessoas = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return pessoas;
    return pessoas.filter((p) =>
      [p.nome, p.cargo, p.email, p.role, p.telefone]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [pessoas, search]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* 4 Cards de KPI no topo (mesmo padrão do EstoqueStats) */}
      <DepartamentoHeaderStats departamento={departamento} />

      {/* Toolbar do Setor (mesmo visual da EstoqueToolbar) */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-xs space-y-4 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight leading-tight">
                {departamento.nome} — Colaboradores
              </h1>
              <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                {departamento.codigo}
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-500 font-medium mt-0.5 sm:mt-1">
              {departamento.descricao || 'Visualize a equipe alocada neste departamento, cargos, status e contatos'}
            </p>
          </div>

          <button
            type="button"
            onClick={onNavigateToModulos}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 text-xs font-bold transition-all cursor-pointer shrink-0"
          >
            <Boxes className="w-4 h-4" />
            <span>Ver Módulos do Sistema ({departamento.modulos?.length ?? 0})</span>
          </button>
        </div>

        <div className="border-t border-slate-100" />

        {/* Busca de Colaboradores */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-lg min-w-0">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar colaborador por nome, cargo, e-mail ou perfil..."
              aria-label="Buscar colaborador no departamento"
              className="w-full pl-9 pr-8 py-2.5 bg-slate-50/90 hover:bg-slate-100/60 focus:bg-white border border-slate-200/90 rounded-xl text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/10 transition-all shadow-2xs"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                title="Limpar busca"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <span className="text-xs font-bold text-slate-500 self-end sm:self-center">
            Exibindo <strong className="text-slate-900 font-mono">{filteredPessoas.length}</strong> de{' '}
            <strong className="text-slate-900 font-mono">{pessoas.length}</strong> colaboradores
          </span>
        </div>
      </div>

      {/* Lista de Colaboradores */}
      {filteredPessoas.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-12 text-center space-y-2">
          <Users className="mx-auto h-8 w-8 text-slate-300" />
          <p className="text-sm font-bold text-slate-700">
            {search.trim()
              ? 'Nenhum colaborador corresponde à busca'
              : 'Nenhum colaborador vinculado a este departamento'}
          </p>
          <p className="text-xs text-slate-500">
            {search.trim()
              ? 'Tente pesquisar por outro nome, cargo ou e-mail.'
              : 'Os colaboradores alocados neste setor aparecerão listados aqui.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPessoas.map((pessoa) => (
            <div
              key={pessoa.id}
              className="bg-white border border-slate-200/90 rounded-3xl p-4 sm:p-5 shadow-xs hover:border-slate-300 hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-red-600 text-white font-black text-sm flex items-center justify-center shrink-0 shadow-sm shadow-red-600/20">
                  {pessoa.avatar || pessoa.nome.charAt(0).toUpperCase()}
                </div>

                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm sm:text-base font-black text-slate-900 truncate">
                      {pessoa.nome}
                    </h3>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        pessoa.active
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {pessoa.active ? 'Ativo' : 'Inativo'}
                    </span>

                    {pessoa.hasUser && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" />
                        {pessoa.role}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-500 font-semibold truncate">
                    {pessoa.cargo || 'Colaborador'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                {pessoa.telefone && (
                  <span className="inline-flex items-center gap-1.5 font-mono bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200/80">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    {pessoa.telefone}
                  </span>
                )}
                {pessoa.email && (
                  <a
                    href={`mailto:${pessoa.email}`}
                    className="inline-flex items-center gap-1.5 text-blue-600 hover:underline font-semibold bg-blue-50/60 px-3 py-1.5 rounded-xl border border-blue-200/60 max-w-[240px]"
                    title={pessoa.email}
                  >
                    <Mail className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{pessoa.email}</span>
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
