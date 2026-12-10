'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence } from 'framer-motion';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Toaster } from 'react-hot-toast';

import { AppShell } from '@/layouts/AppShell';
import { usePermissaoPagina } from '@/features/departamentos/hooks/usePermissaoPagina';

import { usePonto } from '../hooks/usePonto';
import { PontoSidebar } from './Sidebar/PontoSidebar';
import { MeuPontoPanel } from './MeuPonto/MeuPontoPanel';
import { EspelhoMensalPanel } from './Espelho/EspelhoMensalPanel';
import { EquipeOnlinePanel } from './Equipe/EquipeOnlinePanel';
import { AjustesAdminPanel } from './Ajustes/AjustesAdminPanel';
import { CredenciaisTotemPanel } from './Credenciais/CredenciaisTotemPanel';
import type { PontoSubModule } from '../types';

const SUBMODULE_TO_SLUG: Record<PontoSubModule, string> = {
  registrar: 'ponto:registrar',
  'meu-espelho': 'ponto:meu-espelho',
  equipe: 'ponto:equipe',
  'espelho-equipe': 'ponto:espelho-equipe',
  ajustes: 'ponto:ajustes',
  credenciais: 'ponto:credenciais',
};

const ADMIN_SUBMODULES: PontoSubModule[] = [
  'equipe',
  'espelho-equipe',
  'ajustes',
  'credenciais',
];

export default function PontoView() {
  const router = useRouter();
  const { can, role } = usePermissaoPagina();
  const [activeSubModule, setActiveSubModule] =
    useState<PontoSubModule>('registrar');
  const ponto = usePonto(activeSubModule);

  const isAdministrativo =
    Boolean(ponto.meuHoje?.is_administrativo) || role === 'admin';

  const allowedSubModules = useMemo<PontoSubModule[]>(() => {
    const base: PontoSubModule[] = ['registrar', 'meu-espelho'];

    if (isAdministrativo) {
      for (const admSub of ADMIN_SUBMODULES) {
        if (role === 'admin' || can('view', SUBMODULE_TO_SLUG[admSub]) || ponto.meuHoje?.is_administrativo) {
          base.push(admSub);
        }
      }
    }

    return base;
  }, [can, role, isAdministrativo, ponto.meuHoje?.is_administrativo]);

  useEffect(() => {
    if (
      allowedSubModules.length > 0 &&
      !allowedSubModules.includes(activeSubModule)
    ) {
      setActiveSubModule(allowedSubModules[0]);
    }
  }, [allowedSubModules, activeSubModule]);

  // Carrega a lista de funcionários do Auth quando o Administrativo abre o Espelho Geral
  useEffect(() => {
    if (
      isAdministrativo &&
      (activeSubModule === 'espelho-equipe' || activeSubModule === 'credenciais') &&
      ponto.funcionarios.length === 0
    ) {
      ponto.carregarFuncionarios().catch(() => {});
    }
  }, [isAdministrativo, activeSubModule]);

  if (allowedSubModules.length === 0) {
    return (
      <AppShell activeModule="ponto">
        <div className="max-w-lg mx-auto my-12 rounded-3xl border border-red-200 bg-white p-10 text-center space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-black text-slate-900">
              Acesso Restrito ao Módulo de Ponto
            </h2>
            <p className="text-xs text-slate-500">
              Solicite a liberação ao Departamento Administrativo.
            </p>
          </div>
          <button
            type="button"
            onClick={() => router.push('/dashboard')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar ao Painel Principal</span>
          </button>
        </div>
      </AppShell>
    );
  }

  const pendingAjustes = ponto.meuHoje?.ajustes_pendentes ?? 0;

  return (
    <AppShell activeModule="ponto">
      <Toaster position="top-right" />

      <div className="flex flex-col md:flex-row gap-4 md:gap-8 items-start w-full pb-20 md:pb-0">
        <PontoSidebar
          active={activeSubModule}
          allowedSubModules={allowedSubModules}
          pendingAjustesCount={pendingAjustes}
          isAdministrativo={isAdministrativo}
          onChange={setActiveSubModule}
        />

        <div className="flex-1 min-w-0 w-full">
          <AnimatePresence mode="wait">
            {activeSubModule === 'registrar' ? (
              <MeuPontoPanel
                key="registrar"
                meuHoje={ponto.meuHoje}
                loading={ponto.loadingHoje}
                punching={ponto.punching}
                onRegistrarBatida={async (tipo, obs) => {
                  await ponto.registrarMinhaBatida(tipo, obs);
                }}
              />
            ) : activeSubModule === 'meu-espelho' ? (
              <EspelhoMensalPanel
                key="meu-espelho"
                mode="self"
                espelho={ponto.meuEspelho}
                loading={ponto.loadingMeuEspelho}
                mes={ponto.meuMes}
                onChangeMes={ponto.setMeuMes}
                onReload={() => ponto.carregarMeuEspelho()}
              />
            ) : activeSubModule === 'equipe' ? (
              <EquipeOnlinePanel
                key="equipe"
                data={ponto.equipeDate}
                painel={ponto.painelEquipe}
                loading={ponto.loadingEquipe}
                onChangeData={ponto.setEquipeDate}
                onReload={() => ponto.carregarPainelEquipe()}
                onOpenEspelhoColaborador={(colabId, mesAno) => {
                  ponto.setSelectedColabId(colabId);
                  ponto.setAdminMes(mesAno);
                  setActiveSubModule('espelho-equipe');
                }}
              />
            ) : activeSubModule === 'espelho-equipe' ? (
              <EspelhoMensalPanel
                key="espelho-equipe"
                mode="admin"
                espelho={ponto.adminEspelho}
                loading={ponto.loadingAdminEspelho}
                mes={ponto.adminMes}
                onChangeMes={ponto.setAdminMes}
                onReload={() => ponto.carregarEspelhoAdmin()}
                funcionarios={ponto.funcionarios}
                selectedColabId={ponto.selectedColabId}
                onSelectColab={ponto.setSelectedColabId}
              />
            ) : activeSubModule === 'ajustes' ? (
              <AjustesAdminPanel
                key="ajustes"
                ajustes={ponto.ajustesAdmin}
                loading={ponto.loadingAjustes}
                statusFiltro={ponto.ajustesStatusFiltro}
                onChangeStatusFiltro={ponto.setAjustesStatusFiltro}
                onReload={() => ponto.carregarAjustesAdmin()}
                onAfterDecision={ponto.carregarMeuHoje}
              />
            ) : (
              <CredenciaisTotemPanel
                key="credenciais"
                funcionarios={ponto.funcionarios}
                loading={ponto.loadingFuncionarios}
                onReload={ponto.carregarFuncionarios}
              />
            )}
          </AnimatePresence>
        </div>
      </div>
    </AppShell>
  );
}
