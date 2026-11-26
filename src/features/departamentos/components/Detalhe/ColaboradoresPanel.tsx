'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Boxes,
  Eye,
  Mail,
  Pencil,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { getSubpaginasByModuloSlug } from '../../modules.manifest';
import { usePermissaoPagina } from '../../hooks/usePermissaoPagina';
import { AddColaboradorModal } from './AddColaboradorModal';
import { EditColaboradorPermissoesModal } from './EditColaboradorPermissoesModal';
import type {
  DepartamentoColaborador,
  DepartamentoDetalhe,
  ModuloSistema,
} from '../../types';

interface ColaboradoresPanelProps {
  departamento: DepartamentoDetalhe;
  catalogoModulos?: ModuloSistema[];
  onNavigateToModulos?: () => void;
  onColaboradorAdded?: () => void;
}

export function ColaboradoresPanel({
  departamento,
  catalogoModulos = [],
  onNavigateToModulos,
  onColaboradorAdded,
}: ColaboradoresPanelProps) {
  const [search, setSearch] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingPermissoesColab, setEditingPermissoesColab] =
    useState<DepartamentoColaborador | null>(null);
  const { can } = usePermissaoPagina('departamentos:colaboradores');
  const canCreateColab = can('create', 'departamentos:colaboradores');
  const canEditColab = can('edit', 'departamentos:colaboradores');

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

          {canCreateColab && (
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="flex-1 sm:flex-none px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-xs font-black transition-all shadow-md shadow-blue-600/25 flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span>Adicionar Colaborador</span>
            </button>
          )}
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

                  {/* Telas / Páginas que o colaborador pode visualizar */}
                  {((pessoa.modulos && pessoa.modulos.length > 0) ||
                    (departamento.modulos && departamento.modulos.length > 0)) && (
                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
                      {(pessoa.modulos && pessoa.modulos.length > 0
                        ? pessoa.modulos
                        : departamento.modulos
                      ).map((mod) => {
                        const subpaginasCatalogo = getSubpaginasByModuloSlug(mod.slug);
                        const permMap = pessoa.permissoes;
                        const paginasLiberadas = permMap
                          ? subpaginasCatalogo.filter((p) => permMap[p.slug]?.view).length
                          : mod.paginas && mod.paginas.length > 0
                          ? mod.paginas.length
                          : subpaginasCatalogo.length;
                        const totalPaginas = subpaginasCatalogo.length;

                        const hasCreate = permMap
                          ? subpaginasCatalogo.some((p) => permMap[p.slug]?.create)
                          : pessoa.role === 'admin' || pessoa.role === 'coordenador';
                        const hasEdit = permMap
                          ? subpaginasCatalogo.some((p) => permMap[p.slug]?.edit)
                          : pessoa.role === 'admin' || pessoa.role === 'coordenador';
                        const hasDelete = permMap
                          ? subpaginasCatalogo.some((p) => permMap[p.slug]?.delete)
                          : pessoa.role === 'admin';

                        return (
                          <span
                            key={mod.slug}
                            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200/80"
                            title={`Acesso liberado: ${mod.nome} (${paginasLiberadas}/${totalPaginas} páginas)`}
                          >
                            <Boxes className="w-3 h-3 text-red-500 shrink-0" />
                            <span>{mod.nome}</span>
                            {totalPaginas > 0 && (
                              <span className="text-[9px] font-mono text-slate-500">
                                ({paginasLiberadas}/{totalPaginas})
                              </span>
                            )}
                            <span className="inline-flex items-center gap-0.5 pl-1 border-l border-slate-200">
                              <Eye className="w-2.5 h-2.5 text-emerald-600" />
                              {hasCreate && (
                                <Plus className="w-2.5 h-2.5 text-blue-600" />
                              )}
                              {hasEdit && (
                                <Pencil className="w-2.5 h-2.5 text-amber-600" />
                              )}
                              {hasDelete && (
                                <Trash2 className="w-2.5 h-2.5 text-red-600" />
                              )}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-600 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                {canEditColab && (
                  <button
                    type="button"
                    onClick={() => setEditingPermissoesColab(pessoa)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer shadow-2xs"
                    title="Configurar páginas e ações (Ver, Adicionar, Editar, Excluir) deste colaborador"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Permissões</span>
                  </button>
                )}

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

      {/* Modal Adicionar Colaborador */}
      <AddColaboradorModal
        open={isAddModalOpen}
        departamento={departamento}
        catalogoModulos={catalogoModulos}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={() => {
          onColaboradorAdded?.();
        }}
      />

      {/* Modal Editar Permissões por Página e Ação do Colaborador */}
      <EditColaboradorPermissoesModal
        open={Boolean(editingPermissoesColab)}
        colaborador={editingPermissoesColab}
        departamento={departamento}
        catalogoModulos={catalogoModulos}
        onClose={() => setEditingPermissoesColab(null)}
        onSuccess={() => {
          onColaboradorAdded?.();
        }}
      />
    </motion.div>
  );
}
