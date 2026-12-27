'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Toaster } from 'react-hot-toast';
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

  const turnoEncerrado = turno?.status === 'encerrado';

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
      <Toaster position="top-right" />

      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Toolbar & Filtros */}
        <ComandasToolbar
          busca={busca}
          onBuscaChange={setBusca}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          turnoEncerrado={turnoEncerrado}
          canAdicionar={canCreateComanda}
          canEncerrarTurno={canEncerrarTurno}
          onEncerrarCozinha={() => setShowEncerrarModal(true)}
          onReabrirCozinha={reabrirCozinha}
          onAdicionarComanda={() => {
            setEditingComanda(null);
            setShowRegistrarModal(true);
          }}
        />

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
              Nenhuma comanda encontrada para os filtros atuais.
            </p>
            <p className="text-xs text-slate-500">
              Clique em <strong>+ Adicionar comanda</strong> para registrar uma nova produção.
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
                disabled={turnoEncerrado}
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
