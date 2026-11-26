'use client';

import { useState, useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Loader2,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { Portal } from '@/components/ui/Portal';
import { CustomSelect } from '@/components/ui/CustomSelect';
import {
  SYSTEM_MODULES_MANIFEST,
  buildDefaultPermissoesForRole,
  getSubpaginasByModuloSlug,
} from '../../modules.manifest';
import { updatePermissoesColaborador } from '../../services/departamentosService';
import { PermissoesChecklistEditor } from './PermissoesChecklistEditor';
import type {
  DepartamentoColaborador,
  DepartamentoDetalhe,
  ModuloPaginaItem,
  ModuloSistema,
  PermissoesPorPaginaMap,
} from '../../types';

interface EditColaboradorPermissoesModalProps {
  open: boolean;
  colaborador: DepartamentoColaborador | null;
  departamento: DepartamentoDetalhe;
  catalogoModulos?: ModuloSistema[];
  onClose: () => void;
  onSuccess: () => void;
}

const ROLE_OPTIONS = [
  { value: 'operador', label: 'Operador (Somente Visualização)' },
  { value: 'coordenador', label: 'Coordenador (Ver + Adicionar + Editar)' },
  { value: 'admin', label: 'Administrador (Acesso Total)' },
];

export function EditColaboradorPermissoesModal({
  open,
  colaborador,
  departamento,
  catalogoModulos = [],
  onClose,
  onSuccess,
}: EditColaboradorPermissoesModalProps) {
  const [role, setRole] = useState('operador');
  const [permissoes, setPermissoes] = useState<PermissoesPorPaginaMap>({});
  const [isSaving, setIsSaving] = useState(false);

  const modulosDoDepartamento = useMemo<
    (ModuloSistema & { subpaginas: ModuloPaginaItem[] })[]
  >(() => {
    const baseCatalogo: ModuloSistema[] =
      catalogoModulos.length > 0
        ? catalogoModulos
        : SYSTEM_MODULES_MANIFEST.map((m, idx) => ({
            id: m.slug,
            slug: m.slug,
            nome: m.nome,
            descricao: m.descricao,
            rota: m.rota,
            icone: m.icone,
            status: m.status,
            ordem: m.ordem ?? idx + 1,
          }));

    const cod = (departamento.codigo || '').toUpperCase();
    const depSlugsFromObj = (departamento.modulos || []).map((m) =>
      m.slug.toLowerCase()
    );

    const allowedSlugs =
      depSlugsFromObj.length > 0
        ? depSlugsFromObj
        : SYSTEM_MODULES_MANIFEST.filter((m) =>
            (m.departamentosCodigos || []).includes(cod)
          ).map((m) => m.slug.toLowerCase());

    const filtered =
      allowedSlugs.length > 0
        ? baseCatalogo.filter((m) =>
            allowedSlugs.includes(m.slug.toLowerCase())
          )
        : baseCatalogo;

    return filtered.map((mod) => ({
      ...mod,
      subpaginas: getSubpaginasByModuloSlug(mod.slug),
    }));
  }, [catalogoModulos, departamento.modulos, departamento.codigo]);

  const todasPaginasDoDepartamento = useMemo<ModuloPaginaItem[]>(() => {
    return modulosDoDepartamento.flatMap((m) => m.subpaginas);
  }, [modulosDoDepartamento]);

  useEffect(() => {
    if (open && colaborador) {
      const initialRole = colaborador.role || 'operador';
      setRole(initialRole);

      if (
        colaborador.permissoes &&
        Object.keys(colaborador.permissoes).length > 0
      ) {
        setPermissoes(colaborador.permissoes);
      } else {
        setPermissoes(
          buildDefaultPermissoesForRole(
            initialRole,
            todasPaginasDoDepartamento,
            departamento.codigo
          )
        );
      }
    }
  }, [open, colaborador, todasPaginasDoDepartamento, departamento.codigo]);

  if (!colaborador) return null;

  const handleRoleChange = (newRole: string) => {
    setRole(newRole);
    setPermissoes(
      buildDefaultPermissoesForRole(
        newRole,
        todasPaginasDoDepartamento,
        departamento.codigo
      )
    );
  };

  const handleRestoreDefaults = () => {
    setPermissoes(
      buildDefaultPermissoesForRole(
        role,
        todasPaginasDoDepartamento,
        departamento.codigo
      )
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    const hasAtLeastOneView = todasPaginasDoDepartamento.some(
      (p) => permissoes[p.slug]?.view
    );
    if (!hasAtLeastOneView) {
      toast.error(
        'Selecione pelo menos 1 página com permissão de Visualizar para o colaborador.'
      );
      return;
    }

    setIsSaving(true);
    try {
      await updatePermissoesColaborador(colaborador.id, permissoes, role);
      toast.success(
        `Permissões de "${colaborador.nome}" atualizadas com sucesso!`
      );
      onClose();
      onSuccess();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar as permissões do colaborador.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Portal>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => !isSaving && onClose()}
              className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            />

            {/* Modal Dialog */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-100 flex flex-col max-h-[92vh] overflow-hidden z-10"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-red-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-xs">
                    {colaborador.avatar ||
                      colaborador.nome.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-black text-slate-900 tracking-tight leading-tight">
                        Permissões de {colaborador.nome}
                      </h2>
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                        {departamento.codigo}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                      {colaborador.cargo || 'Colaborador'} • {colaborador.email}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSaving}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <form
                onSubmit={handleSave}
                className="flex-1 overflow-y-auto p-6 space-y-4"
              >
                {/* Checklist de Páginas + Ações */}
                <PermissoesChecklistEditor
                  departamentoNome={departamento.nome}
                  departamentoCodigo={departamento.codigo}
                  modulosDoDepartamento={modulosDoDepartamento}
                  permissoes={permissoes}
                  onChange={setPermissoes}
                  onRestoreDefaults={handleRestoreDefaults}
                />

                {/* Footer */}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isSaving}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white text-xs font-black transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Salvando Permissões...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>Salvar Permissões</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}
