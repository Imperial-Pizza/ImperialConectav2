'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence } from 'framer-motion';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';

import { AppShell } from '@/layouts/AppShell';
import { usePermissaoPagina } from '@/features/departamentos/hooks/usePermissaoPagina';

import { EstoqueSidebar } from './Sidebar/EstoqueSidebar';
import { EstoquePanel } from './Estoque/EstoquePanel';
import { FornecedoresPanel } from './Fornecedores/FornecedoresPanel';
import { AddInsumoModal } from './Modals/AddInsumoModal';
import { AddProdutoPesadoModal } from './Modals/AddProdutoPesadoModal';
import { DeleteInsumoModal } from './Modals/DeleteInsumoModal';
import { AddFornecedorModal } from './Modals/AddFornecedorModal';
import { DeleteFornecedorModal } from './Modals/DeleteFornecedorModal';
import { useEstoque } from '../hooks/useEstoque';
import { useProdutosPesados } from '../hooks/useProdutosPesados';
import { useFornecedores } from '../hooks/useFornecedores';
import type { EstoqueSubModule, Fornecedor, Insumo, NovoFornecedor, NovoInsumo, NovoProdutoPesado } from '../types';

const ESTOQUE_SUBMODULE_TO_SLUG: Record<EstoqueSubModule, string> = {
  estoque: 'estoque:controle',
  fornecedores: 'estoque:fornecedores',
};

export default function EstoqueView() {
  const router = useRouter();
  const { can } = usePermissaoPagina();

  const allowedSubModules = useMemo<EstoqueSubModule[]>(() => {
    const all: EstoqueSubModule[] = [
      'estoque',
      'fornecedores',
    ];
    return all.filter((sub) => can('view', ESTOQUE_SUBMODULE_TO_SLUG[sub]));
  }, [can]);

  const [activeSubModule, setActiveSubModule] = useState<EstoqueSubModule>('estoque');

  useEffect(() => {
    if (
      allowedSubModules.length > 0 &&
      !allowedSubModules.includes(activeSubModule)
    ) {
      setActiveSubModule(allowedSubModules[0]);
    }
  }, [allowedSubModules, activeSubModule]);

  // Estados de Modais de Insumos
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingInsumo, setEditingInsumo] = useState<Insumo | null>(null);
  const [deletingInsumo, setDeletingInsumo] = useState<Insumo | null>(null);
  const [weighingInsumo, setWeighingInsumo] = useState<Insumo | null>(null);
  const [weighingMode, setWeighingMode] = useState<'pesar' | 'saida'>('pesar');

  // Estados de Modais de Fornecedores
  const [showAddFornecedorModal, setShowAddFornecedorModal] = useState(false);
  const [editingFornecedor, setEditingFornecedor] = useState<Fornecedor | null>(null);
  const [deletingFornecedor, setDeletingFornecedor] = useState<Fornecedor | null>(null);

  const estoque = useEstoque();
  const produtosPesadosHook = useProdutosPesados();
  const fornecedoresHook = useFornecedores();

  // Handlers de Insumos
  const handleAddInsumo = async (novo: NovoInsumo) => {
    try {
      await estoque.addInsumo(novo);
      toast.success('Insumo cadastrado com sucesso!');
    } catch {
      toast.error('Não foi possível cadastrar o insumo.');
      throw new Error('add-insumo-failed');
    }
  };

  const handleEditInsumo = async (dados: NovoInsumo) => {
    if (!editingInsumo) return;
    try {
      await estoque.editInsumo(editingInsumo.id, dados);
      toast.success('Insumo atualizado com sucesso!');
      setEditingInsumo(null);
    } catch {
      toast.error('Não foi possível atualizar o insumo.');
      throw new Error('edit-insumo-failed');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingInsumo) return;
    try {
      await estoque.deleteInsumo(deletingInsumo.id);
      toast.success(`Insumo ${deletingInsumo.nome} excluído com sucesso!`);
      setDeletingInsumo(null);
    } catch {
      toast.error('Não foi possível excluir o insumo.');
    }
  };

  const handleWeighInsumo = async (dados: NovoProdutoPesado) => {
    if (!weighingInsumo) return;
    const pesoPesado = Number((dados.pesoUnitarioKg * dados.quantidadePacotes).toFixed(3));
    try {
      await produtosPesadosHook.addProdutoPesado(dados);
      const novoSaldo = await estoque.ajustarEstoque(weighingInsumo.id, -pesoPesado);
      toast.success(
        `${pesoPesado} ${weighingInsumo.unidade} separados (${dados.nome})! Estoque de ${weighingInsumo.nome} atualizado para ${novoSaldo} ${weighingInsumo.unidade}.`
      );
      setWeighingInsumo(null);
    } catch {
      toast.error('Não foi possível registrar a pesagem do insumo.');
      throw new Error('weigh-insumo-failed');
    }
  };

  const handleBaixaPesadoInsumo = async (quantidade: number) => {
    if (!weighingInsumo) return;
    try {
      const novoSaldoPesado = await produtosPesadosHook.darBaixaPesadoInsumo(
        weighingInsumo.id,
        quantidade,
        'Consumo / Saída de produto pesado'
      );
      toast.success(
        `Saída de ${quantidade} ${weighingInsumo.unidade} registrada! Saldo pesado de ${weighingInsumo.nome}: ${novoSaldoPesado} ${weighingInsumo.unidade}.`
      );
      setWeighingInsumo(null);
    } catch (err) {
      toast.error(
        err instanceof Error && err.message
          ? err.message
          : 'Não foi possível dar baixa no produto pesado.'
      );
      throw err;
    }
  };

  // Handlers de Fornecedores
  const handleAddFornecedor = async (novo: NovoFornecedor) => {
    try {
      await fornecedoresHook.addFornecedor(novo);
      toast.success('Fornecedor cadastrado com sucesso!');
    } catch {
      toast.error('Não foi possível cadastrar o fornecedor.');
      throw new Error('add-fornecedor-failed');
    }
  };

  const handleEditFornecedor = async (dados: NovoFornecedor) => {
    if (!editingFornecedor) return;
    try {
      await fornecedoresHook.editFornecedor(editingFornecedor.id, dados);
      toast.success('Fornecedor atualizado com sucesso!');
      setEditingFornecedor(null);
    } catch {
      toast.error('Não foi possível atualizar o fornecedor.');
      throw new Error('edit-fornecedor-failed');
    }
  };

  const handleConfirmDeleteFornecedor = async () => {
    if (!deletingFornecedor) return;
    try {
      await fornecedoresHook.deleteFornecedor(deletingFornecedor.id);
      toast.success(`Fornecedor ${deletingFornecedor.nome} removido com sucesso!`);
      setDeletingFornecedor(null);
    } catch {
      toast.error('Não foi possível remover o fornecedor.');
    }
  };

  const fornecedoresNomes = fornecedoresHook.fornecedores.map((f) => f.nome);
  const insumosDisponiveis = useMemo(
    () => estoque.items.map((i) => `${i.nome} (${i.codigo})`),
    [estoque.items]
  );

  const weighedByInsumoId = useMemo(() => {
    const map: Record<number, number> = {};
    for (const insumo of estoque.items) {
      const codigoTag = `(${insumo.codigo})`.toLowerCase();
      const nomeNorm = insumo.nome.trim().toLowerCase();
      const total = produtosPesadosHook.items.reduce((acc, prod) => {
        if (prod.insumoOrigemId && prod.insumoOrigemId === insumo.id) {
          return acc + (Number(prod.pesoTotalKg) || 0);
        }
        const origem = (prod.insumoOrigem || '').trim().toLowerCase();
        const prodNome = (prod.nome || '').trim().toLowerCase();
        if (
          (origem && (origem.includes(codigoTag) || origem === nomeNorm)) ||
          prodNome.startsWith(`${nomeNorm} (pesado`)
        ) {
          return acc + (Number(prod.pesoTotalKg) || 0);
        }
        return acc;
      }, 0);
      if (total > 0) {
        map[insumo.id] = Number(total.toFixed(3));
      }
    }
    return map;
  }, [estoque.items, produtosPesadosHook.items]);

  if (allowedSubModules.length === 0) {
    return (
      <AppShell activeModule="estoque">
        <div className="max-w-lg mx-auto my-12 rounded-3xl border border-red-200 bg-white p-10 text-center space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-black text-slate-900">
              Acesso Restrito ao Módulo de Estoque
            </h2>
            <p className="text-xs text-slate-500">
              Seu usuário não possui nenhuma página liberada neste módulo. Solicite a liberação ao administrador do departamento.
            </p>
          </div>
          <button
            type="button"
            onClick={() => router.push('/dashboard')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar ao Painel Principal</span>
          </button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell activeModule="estoque">
      <Toaster position="top-right" />

      <div className="flex flex-col md:flex-row gap-4 md:gap-8 items-start w-full pb-20 md:pb-0">
        <EstoqueSidebar
          active={activeSubModule}
          allowedSubModules={allowedSubModules}
          lowStockCount={estoque.lowStockCount}
          onChange={setActiveSubModule}
        />

        <div className="flex-1 min-w-0 w-full">
          <AnimatePresence mode="wait">
            {activeSubModule === 'estoque' ? (
              <EstoquePanel
                key="estoque"
                estoque={estoque}
                fornecedores={fornecedoresHook.fornecedores}
                weighedByInsumoId={weighedByInsumoId}
                onAddInsumo={() => {
                  if (!can('create', 'estoque:controle')) {
                    toast.error('Você não tem permissão para adicionar insumos.');
                    return;
                  }
                  setEditingInsumo(null);
                  setShowAddModal(true);
                }}
                onEditInsumo={(insumo) => {
                  if (!can('edit', 'estoque:controle')) {
                    toast.error('Você não tem permissão para editar insumos.');
                    return;
                  }
                  setEditingInsumo(insumo);
                }}
                onDeleteInsumo={(insumo) => {
                  if (!can('delete', 'estoque:controle')) {
                    toast.error('Você não tem permissão para excluir insumos.');
                    return;
                  }
                  setDeletingInsumo(insumo);
                }}
                onWeighInsumo={(insumo, mode = 'pesar') => {
                  if (
                    !can('create', 'estoque:controle') &&
                    !can('edit', 'estoque:controle') &&
                    !can('movimentar', 'estoque:controle') &&
                    !can('create', 'estoque:produtos-pesados') &&
                    !can('edit', 'estoque:produtos-pesados')
                  ) {
                    toast.error('Você não tem permissão para movimentar produtos pesados.');
                    return;
                  }
                  setWeighingMode(mode);
                  setWeighingInsumo(insumo);
                }}
                onNavigateToFornecedores={() => {
                  if (allowedSubModules.includes('fornecedores')) {
                    setActiveSubModule('fornecedores');
                  }
                }}
              />
            ) : (
              <FornecedoresPanel
                key="fornecedores"
                fornecedoresHook={fornecedoresHook}
                onAddFornecedor={() => {
                  if (!can('create', 'estoque:fornecedores')) {
                    toast.error('Você não tem permissão para adicionar fornecedores.');
                    return;
                  }
                  setEditingFornecedor(null);
                  setShowAddFornecedorModal(true);
                }}
                onEditFornecedor={(fornecedor) => {
                  if (!can('edit', 'estoque:fornecedores')) {
                    toast.error('Você não tem permissão para editar fornecedores.');
                    return;
                  }
                  setEditingFornecedor(fornecedor);
                }}
                onDeleteFornecedor={(fornecedor) => {
                  if (!can('delete', 'estoque:fornecedores')) {
                    toast.error('Você não tem permissão para excluir fornecedores.');
                    return;
                  }
                  setDeletingFornecedor(fornecedor);
                }}
              />
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Modal de Cadastro de Insumo */}
      <AddInsumoModal
        open={showAddModal}
        fornecedoresDisponiveis={fornecedoresNomes}
        onClose={() => setShowAddModal(false)}
        onSubmit={handleAddInsumo}
      />

      {/* Modal de Edição de Insumo */}
      <AddInsumoModal
        open={Boolean(editingInsumo)}
        initialData={editingInsumo}
        fornecedoresDisponiveis={fornecedoresNomes}
        onClose={() => setEditingInsumo(null)}
        onSubmit={handleEditInsumo}
      />

      {/* Modal de Confirmação de Exclusão de Insumo */}
      <DeleteInsumoModal
        open={Boolean(deletingInsumo)}
        insumo={deletingInsumo}
        onClose={() => setDeletingInsumo(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* Modal de Pesagem / Fracionamento e Saída de Insumo Pesado */}
      <AddProdutoPesadoModal
        open={Boolean(weighingInsumo)}
        sourceInsumo={weighingInsumo}
        pesoPesadoAtual={weighingInsumo ? weighedByInsumoId[weighingInsumo.id] ?? 0 : 0}
        initialMode={weighingMode}
        insumosDisponiveis={estoque.items.map((i) => `${i.nome} (${i.codigo})`)}
        onClose={() => setWeighingInsumo(null)}
        onSubmit={handleWeighInsumo}
        onBaixaPesado={handleBaixaPesadoInsumo}
      />

      {/* Modal de Cadastro de Fornecedor */}
      <AddFornecedorModal
        open={showAddFornecedorModal}
        onClose={() => setShowAddFornecedorModal(false)}
        onSubmit={handleAddFornecedor}
      />

      {/* Modal de Edição de Fornecedor */}
      <AddFornecedorModal
        open={Boolean(editingFornecedor)}
        initialData={editingFornecedor}
        onClose={() => setEditingFornecedor(null)}
        onSubmit={handleEditFornecedor}
      />

      {/* Modal de Confirmação de Exclusão de Fornecedor */}
      <DeleteFornecedorModal
        open={Boolean(deletingFornecedor)}
        fornecedor={deletingFornecedor}
        onClose={() => setDeletingFornecedor(null)}
        onConfirm={handleConfirmDeleteFornecedor}
      />
    </AppShell>
  );
}
