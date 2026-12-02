'use client';

import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence } from 'framer-motion';
import { ArrowLeft, Building2, Loader2, ShieldAlert } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';

import { AppShell } from '@/layouts/AppShell';
import { usePermissaoPagina } from '../../hooks/usePermissaoPagina';
import { useDepartamentoDetalhe } from '../../hooks/useDepartamentoDetalhe';
import { DepartamentoDetalheSidebar } from './DepartamentoDetalheSidebar';
import { ColaboradoresPanel } from './ColaboradoresPanel';
import { ModulosPanel } from './ModulosPanel';
import type { DepartamentoDetalheSubModule } from '../../types';

interface DepartamentoDetalheViewProps {
  departamentoId: string;
}

export default function DepartamentoDetalheView({
  departamentoId,
}: DepartamentoDetalheViewProps) {
  const router = useRouter();
  const { can } = usePermissaoPagina();
  const canManageModulos = can('edit', 'departamentos:modulos');

  const allowedSubModules = useMemo<DepartamentoDetalheSubModule[]>(() => {
    const list: DepartamentoDetalheSubModule[] = [];
    if (can('view', 'departamentos:colaboradores')) list.push('colaboradores');
    if (can('view', 'departamentos:modulos')) list.push('modulos');
    return list;
  }, [can]);

  const {
    activeSubModule,
    setActiveSubModule,
    departamento,
    catalogoModulos,
    isLoading,
    error,
    reload,
    isSavingModulos,
    isSyncingModulos,
    handleSaveModulos,
    handleSyncModulos,
  } = useDepartamentoDetalhe(departamentoId);

  useEffect(() => {
    if (
      allowedSubModules.length > 0 &&
      !allowedSubModules.includes(activeSubModule)
    ) {
      setActiveSubModule(allowedSubModules[0]);
    }
  }, [allowedSubModules, activeSubModule, setActiveSubModule]);

  const onSaveModulosClick = async (slugs: string[]) => {
    try {
      await handleSaveModulos(slugs);
      toast.success('Módulos do departamento salvos no banco com sucesso!');
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar os módulos do departamento.'
      );
    }
  };

  const onSyncModulosClick = async () => {
    try {
      const res = await handleSyncModulos();
      toast.success(
        `Catálogo sincronizado (${res.created} novos, ${res.updated} atualizados).`
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Não foi possível sincronizar os módulos do sistema.'
      );
    }
  };

  return (
    <AppShell activeModule="departamentos">
      <Toaster position="top-right" />

      <div className="flex flex-col md:flex-row gap-4 md:gap-8 items-start w-full pb-20 md:pb-0">
        <DepartamentoDetalheSidebar
          departamentoNome={departamento?.nome}
          departamentoCodigo={departamento?.codigo}
          active={activeSubModule}
          allowedSubModules={allowedSubModules}
          colaboradoresCount={
            departamento?.pessoas?.length ?? departamento?.colaboradoresCount ?? 0
          }
          modulosCount={departamento?.modulos?.length ?? 0}
          onChange={setActiveSubModule}
          onBackToList={() => router.push('/departamentos')}
        />

        <div className="flex-1 min-w-0 w-full">
          {allowedSubModules.length === 0 ? (
            <div className="rounded-3xl border border-red-200 bg-white p-10 text-center space-y-4">
              <ShieldAlert className="mx-auto h-10 w-10 text-red-500" />
              <div className="space-y-1">
                <p className="text-base font-black text-slate-900">
                  Acesso Restrito aos Detalhes do Departamento
                </p>
                <p className="text-xs text-slate-500">
                  Seu usuário não possui permissão para visualizar Colaboradores ou Módulos do Sistema neste setor.
                </p>
              </div>
              <button
                type="button"
                onClick={() => router.push('/departamentos')}
                className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Voltar aos Departamentos</span>
              </button>
            </div>
          ) : isLoading ? (
            <div className="flex min-h-[340px] items-center justify-center rounded-3xl border border-slate-200/80 bg-white">
              <Loader2 className="h-8 w-8 animate-spin text-red-600" />
            </div>
          ) : error || !departamento ? (
            <div className="rounded-3xl border border-red-200 bg-red-50 p-10 text-center space-y-4">
              <Building2 className="mx-auto h-10 w-10 text-red-400" />
              <div className="space-y-1">
                <p className="text-base font-black text-red-800">
                  {error || 'Departamento não encontrado.'}
                </p>
                <p className="text-xs text-red-600">
                  Verifique se o departamento existe ou volte para a listagem de setores.
                </p>
              </div>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => router.push('/departamentos')}
                  className="px-4 py-2.5 rounded-xl bg-white border border-red-200 text-red-700 text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Voltar aos Departamentos</span>
                </button>
                <button
                  type="button"
                  onClick={reload}
                  className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all cursor-pointer"
                >
                  Tentar novamente
                </button>
              </div>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {activeSubModule === 'colaboradores' ? (
                <ColaboradoresPanel
                  key="colaboradores"
                  departamento={departamento}
                  catalogoModulos={catalogoModulos}
                  onNavigateToModulos={() => setActiveSubModule('modulos')}
                  onColaboradorAdded={reload}
                />
              ) : (
                <ModulosPanel
                  key="modulos"
                  departamento={departamento}
                  catalogoModulos={catalogoModulos}
                  canManageModulos={canManageModulos}
                  isSavingModulos={isSavingModulos}
                  isSyncingModulos={isSyncingModulos}
                  onSaveModulos={onSaveModulosClick}
                  onSyncModulos={onSyncModulosClick}
                  onNavigateToColaboradores={() => setActiveSubModule('colaboradores')}
                />
              )}
            </AnimatePresence>
          )}
        </div>
      </div>
    </AppShell>
  );
}
