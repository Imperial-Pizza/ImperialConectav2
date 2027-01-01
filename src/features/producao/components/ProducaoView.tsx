'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Fingerprint, RefreshCw, ShieldAlert } from 'lucide-react';
import { Toaster } from 'react-hot-toast';
import { Portal } from '@/components/ui/Portal';
import { AppShell } from '@/layouts/AppShell';
import { usePermissaoPagina } from '@/features/departamentos/hooks/usePermissaoPagina';
import { useProducao } from '../hooks/useProducao';
import type { Comanda, ViewMode } from '../types';
import { ComandaRowCard } from './ComandaRowCard';
import { ComandasToolbar } from './ComandasToolbar';
import {
  AtribuirMontadorModal,
  EncerrarCozinhaModal,
  RegistrarErroModal,
} from './ProducaoModals';
import { RegistrarComandaModal } from './RegistrarComandaModal';

export default function ProducaoView() {
  const {
    turno,
    liberacao,
    comandas,
    totalComandasBruto,
    montadores,
    metricas,
    isLoading,
    busca,
    setBusca,
    registrarComandas,
    avancarStatus,
    atribuirMontador,
    editarComanda,
    registrarErro,
    encerrarCozinha,
    reabrirCozinha,
    recarregar,
  } = useProducao();

  const router = useRouter();
  const { can, isLoading: isLoadingPermissoes } = usePermissaoPagina('producao:operacao');
  const canViewProducao = can('view');
  const canCreateComanda = can('create');
  const canEditComanda = can('edit');
  const canAvancarStatus = can('avancar_status');
  const canRegistrarErro = can('registrar_erro');
  const canEncerrarTurno = can('encerrar_turno');

  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [showRegistrarModal, setShowRegistrarModal] = useState(false);
  const [editingComanda, setEditingComanda] = useState<Comanda | null>(null);
  const [assigningComanda, setAssigningComanda] = useState<Comanda | null>(null);
  const [errorComanda, setErrorComanda] = useState<Comanda | null>(null);
  const [showEncerrarModal, setShowEncerrarModal] = useState(false);

  const turnoEncerrado =
    turno?.status === 'encerrado' || liberacao?.estado === 'encerrada';
  const aguardandoMontador =
    !isLoading &&
    !turnoEncerrado &&
    (liberacao?.estado === 'aguardando_montador' ||
      turno?.status === 'aguardando_montador' ||
      liberacao?.liberada === false);
  const operacaoBloqueada = turnoEncerrado || aguardandoMontador;

  if (!isLoadingPermissoes && !canViewProducao) {
    return (
      <AppShell activeModule="producao">
        <div className="max-w-lg mx-auto my-12 px-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center shadow-xs space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto border border-red-100">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-black text-slate-900">Acesso Restrito</h2>
            <p className="text-sm text-slate-500">
              Você não possui permissão para acessar o módulo de Produção (Cozinha).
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
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell activeModule="producao">
      <Portal>
        <Toaster
          position="top-right"
          containerStyle={{ zIndex: 99999 }}
          toastOptions={{
            duration: 4500,
            style: {
              borderRadius: '14px',
              fontSize: '13px',
              fontWeight: 600,
              maxWidth: '420px',
            },
          }}
        />
      </Portal>

      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Toolbar & Filtros */}
        <ComandasToolbar
          busca={busca}
          onBuscaChange={setBusca}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          turnoEncerrado={turnoEncerrado}
          aguardandoMontador={aguardandoMontador}
          liberacao={liberacao}
          canAdicionar={canCreateComanda}
          canEncerrarTurno={canEncerrarTurno}
          onEncerrarCozinha={() => setShowEncerrarModal(true)}
          onReabrirCozinha={reabrirCozinha}
          onAdicionarComanda={() => {
            setEditingComanda(null);
            setShowRegistrarModal(true);
          }}
        />

        {/* Observação de bloqueio: cozinha só abre quando um Montador bater o ponto */}
        {aguardandoMontador && (
          <div
            role="status"
            className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs"
          >
            <div className="flex items-start gap-3.5">
              <span className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
                <Fingerprint className="w-5 h-5" />
              </span>
              <div className="space-y-0.5">
                <h3 className="text-sm font-bold text-amber-950">
                  Cozinha aguardando batida de ponto de Montador
                </h3>
                <p className="text-xs text-amber-800 leading-relaxed">
                  {liberacao?.motivo ||
                    'Observação: a cozinha só abre automaticamente quando um colaborador com cargo Montador bater o ponto de entrada.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
              <button
                type="button"
                onClick={() => void recarregar()}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white hover:bg-amber-100/60 border border-amber-300 text-amber-900 text-xs font-semibold transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Verificar agora</span>
              </button>
              <button
                type="button"
                onClick={() => router.push('/ponto')}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
              >
                <Fingerprint className="w-3.5 h-3.5" />
                <span>Ir para Ponto</span>
              </button>
            </div>
          </div>
        )}

        {/* Lista / Grade de Comandas */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-24 rounded-2xl bg-white border border-slate-200/80 animate-pulse"
              />
            ))}
          </div>
        ) : comandas.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-700">
              {aguardandoMontador
                ? 'A operação será liberada assim que um Montador bater o ponto de entrada.'
                : 'Nenhuma comanda encontrada para os filtros atuais.'}
            </p>
            <p className="text-xs text-slate-500">
              {aguardandoMontador
                ? 'A tela atualiza automaticamente a cada 30 segundos ou ao clicar em "Verificar agora".'
                : (
                  <>
                    Clique em <strong>+ Adicionar comanda</strong> para registrar uma nova produção.
                  </>
                )}
            </p>
          </div>
        ) : (
          <section
            aria-label="Lista de comandas"
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3'
                : 'space-y-3'
            }
          >
            {comandas.map((comanda) => (
              <ComandaRowCard
                key={comanda.id}
                comanda={comanda}
                viewMode={viewMode}
                disabled={operacaoBloqueada}
                canAvancar={canAvancarStatus}
                canEditar={canEditComanda}
                canRegistrarErro={canRegistrarErro}
                onAvancarStatus={avancarStatus}
                onAtribuirMontador={(cmd) => setAssigningComanda(cmd)}
                onEditar={(cmd) => {
                  setEditingComanda(cmd);
                  setShowRegistrarModal(true);
                }}
                onRegistrarErro={(cmd) => setErrorComanda(cmd)}
              />
            ))}
          </section>
        )}
      </div>

      {/* Modais */}
      <RegistrarComandaModal
        open={showRegistrarModal}
        editingComanda={editingComanda}
        montadores={montadores}
        onClose={() => {
          setShowRegistrarModal(false);
          setEditingComanda(null);
        }}
        onCreate={registrarComandas}
        onUpdate={editarComanda}
      />

      <AtribuirMontadorModal
        comanda={assigningComanda}
        montadores={montadores}
        onClose={() => setAssigningComanda(null)}
        onConfirm={atribuirMontador}
      />

      <RegistrarErroModal
        comanda={errorComanda}
        onClose={() => setErrorComanda(null)}
        onConfirm={registrarErro}
      />

      <EncerrarCozinhaModal
        open={showEncerrarModal}
        totalComandas={totalComandasBruto}
        noForno={metricas.noForno}
        onClose={() => setShowEncerrarModal(false)}
        onConfirm={encerrarCozinha}
      />
    </AppShell>
  );
}
