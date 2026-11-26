'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Boxes,
  Building2,
  Check,
  Hash,
  Loader2,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import type { DepartamentoDetalhe, ModuloSistema } from '../types';

interface DepartamentoDetalheModalProps {
  open: boolean;
  departamento: DepartamentoDetalhe | null;
  catalogoModulos?: ModuloSistema[];
  canManageModulos?: boolean;
  isLoading: boolean;
  isSavingModulos?: boolean;
  onSaveModulos?: (departamentoId: string, modulosSlugs: string[]) => Promise<void>;
  onClose: () => void;
}

export function DepartamentoDetalheModal({
  open,
  departamento,
  catalogoModulos = [],
  canManageModulos = false,
  isLoading,
  isSavingModulos = false,
  onSaveModulos,
  onClose,
}: DepartamentoDetalheModalProps) {
  const [activeTab, setActiveTab] = useState<'equipe' | 'modulos'>('equipe');
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);

  useEffect(() => {
    if (departamento) {
      setSelectedSlugs((departamento.modulos || []).map((m) => m.slug));
      setActiveTab('equipe');
    }
  }, [departamento?.id, departamento?.modulos]);

  if (!open || !departamento) return null;

  const pessoas = departamento.pessoas || [];
  const modulosVinculados = departamento.modulos || [];
  const listaModulosDisponiveis =
    catalogoModulos.length > 0 ? catalogoModulos : modulosVinculados;

  const toggleModulo = (slug: string) => {
    if (!canManageModulos) return;
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const handleSave = async () => {
    if (!onSaveModulos) return;
    await onSaveModulos(departamento.id, selectedSlugs);
  };

  return (
    <Portal>
      <AnimatePresence>
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.96, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0, y: 12 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 max-h-[88vh] flex flex-col gap-5"
          >
            {/* Cabeçalho */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-slate-900 to-slate-800 text-amber-400 flex items-center justify-center shrink-0 shadow-md">
                  <Building2 className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg sm:text-xl font-black text-slate-900 truncate">
                      {departamento.nome}
                    </h2>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-slate-100 text-slate-600 border border-slate-200">
                      {departamento.codigo}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {departamento.descricao || 'Setor operacional da Imperial Pizza'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar detalhes"
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Resumo do Setor */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-red-600" />
                  Gestor Responsável
                </span>
                <p className="font-bold text-slate-900 truncate">
                  {departamento.gestor || 'Não definido'}
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Hash className="w-3.5 h-3.5 text-amber-600" />
                  Centro de Custo
                </span>
                <p className="font-mono font-bold text-slate-900 truncate">
                  {departamento.centroCusto || 'Não informado'}
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-blue-600" />
                  E-mail do Setor
                </span>
                <p className="font-semibold text-blue-600 truncate" title={departamento.email}>
                  {departamento.email || 'Não informado'}
                </p>
              </div>
            </div>

            {/* Abas: Colaboradores / Módulos do Sistema */}
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
              <button
                type="button"
                onClick={() => setActiveTab('equipe')}
                className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer ${
                  activeTab === 'equipe'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Colaboradores ({departamento.colaboradoresCount})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('modulos')}
                className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer ${
                  activeTab === 'modulos'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                <Boxes className="w-3.5 h-3.5" />
                <span>Módulos do Sistema ({modulosVinculados.length})</span>
              </button>
            </div>

            {/* Conteúdo da Aba Selecionada */}
            {activeTab === 'equipe' ? (
              <div className="flex-1 min-h-0 flex flex-col space-y-3">
                <div className="flex-1 overflow-y-auto pr-1 space-y-2.5">
                  {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="w-6 h-6 animate-spin text-red-600" />
                    </div>
                  ) : pessoas.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center space-y-1">
                      <p className="text-xs font-bold text-slate-700">
                        Nenhum colaborador vinculado a este departamento
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Os colaboradores alocados neste setor aparecerão listados aqui.
                      </p>
                    </div>
                  ) : (
                    pessoas.map((pessoa) => (
                      <div
                        key={pessoa.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/60 hover:bg-white transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-red-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                            {pessoa.avatar || pessoa.nome.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-xs font-black text-slate-900 truncate">
                                {pessoa.nome}
                              </p>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                                  pessoa.active
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-slate-200 text-slate-600'
                                }`}
                              >
                                {pessoa.active ? 'Ativo' : 'Inativo'}
                              </span>
                              {pessoa.hasUser && (
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1">
                                  <ShieldCheck className="w-2.5 h-2.5" />
                                  {pessoa.role}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 font-medium truncate">
                              {pessoa.cargo || 'Colaborador'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 text-[11px] text-slate-500 shrink-0">
                          {pessoa.telefone && (
                            <span className="flex items-center gap-1 font-mono">
                              <Phone className="w-3 h-3 text-slate-400" />
                              {pessoa.telefone}
                            </span>
                          )}
                          {pessoa.email && (
                            <a
                              href={`mailto:${pessoa.email}`}
                              className="flex items-center gap-1 text-blue-600 hover:underline truncate max-w-[180px]"
                              title={pessoa.email}
                            >
                              <Mail className="w-3 h-3 shrink-0" />
                              <span className="truncate">{pessoa.email}</span>
                            </a>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <div className="flex-1 min-h-0 flex flex-col space-y-3">
                <p className="text-[11px] text-slate-500">
                  {canManageModulos
                    ? 'Selecione quais módulos do sistema pertencem a este departamento e salve no banco de dados.'
                    : 'Módulos do sistema vinculados a este departamento no banco de dados.'}
                </p>

                <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {listaModulosDisponiveis.length === 0 ? (
                    <div className="col-span-full rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center space-y-1">
                      <p className="text-xs font-bold text-slate-700">
                        Nenhum módulo registrado no banco
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Use o botão &ldquo;Sincronizar Módulos&rdquo; na barra superior para registrar os módulos do sistema.
                      </p>
                    </div>
                  ) : (
                    listaModulosDisponiveis.map((mod) => {
                      const checked = selectedSlugs.includes(mod.slug);
                      return (
                        <button
                          key={mod.slug}
                          type="button"
                          disabled={!canManageModulos}
                          onClick={() => toggleModulo(mod.slug)}
                          className={`text-left p-3.5 rounded-2xl border transition-all flex items-start gap-3 ${
                            checked
                              ? 'bg-red-50/60 border-red-300 shadow-2xs'
                              : 'bg-slate-50/60 border-slate-200/80 hover:bg-white'
                          } ${canManageModulos ? 'cursor-pointer' : 'cursor-default'}`}
                        >
                          <div
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                              checked
                                ? 'bg-red-600 border-red-600 text-white'
                                : 'bg-white border-slate-300'
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </div>

                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-black text-slate-900 truncate">
                                {mod.nome}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase shrink-0 ${
                                  mod.status === 'ativo'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : mod.status === 'em_breve'
                                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                      : 'bg-slate-200 text-slate-600'
                                }`}
                              >
                                {mod.status === 'ativo'
                                  ? 'Ativo'
                                  : mod.status === 'em_breve'
                                    ? 'Em Breve'
                                    : 'Inativo'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 line-clamp-2">
                              {mod.descricao || mod.rota}
                            </p>
                            <span className="inline-block font-mono text-[10px] text-slate-400">
                              {mod.rota}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Rodapé */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              {activeTab === 'modulos' && canManageModulos && onSaveModulos && (
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={isSavingModulos}
                  className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-bold transition-all inline-flex items-center gap-2 cursor-pointer"
                >
                  {isSavingModulos ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>{isSavingModulos ? 'Salvando...' : 'Salvar Módulos'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </motion.div>
        </div>
      </AnimatePresence>
    </Portal>
  );
}
