'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Scale, X, Save, Loader2 } from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { CATEGORIAS_PRODUTO_PESADO } from '../../utils/constants';
import { formatCurrency } from '../../utils/format';
import type { Insumo, NovoProdutoPesado, ProdutoPesado } from '../../types';

interface AddProdutoPesadoModalProps {
  open: boolean;
  initialData?: ProdutoPesado | null;
  sourceInsumo?: Insumo | null;
  insumosDisponiveis?: string[];
  onClose: () => void;
  onSubmit: (dados: NovoProdutoPesado) => Promise<unknown> | void;
}

const SUB_UNIDADE_POR_UNIDADE: Record<string, string> = {
  kg: 'g',
  L: 'ml',
};

function splitQuantidadeComposta(valor: number): { inteira: string; sub: string } {
  if (!valor || valor <= 0) return { inteira: '', sub: '' };
  let inteira = Math.floor(valor);
  let sub = Math.round((valor - inteira) * 1000);
  if (sub >= 1000) {
    inteira += 1;
    sub = 0;
  }
  return { inteira: String(inteira), sub: sub > 0 ? String(sub) : '' };
}

export function AddProdutoPesadoModal({
  open,
  initialData,
  sourceInsumo,
  onClose,
  onSubmit,
}: AddProdutoPesadoModalProps) {
  const [nome, setNome] = useState('');
  const [qtdSimples, setQtdSimples] = useState('');
  const [qtdComposta, setQtdComposta] = useState({ inteira: '', sub: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const unidade = sourceInsumo?.unidade || 'kg';
  const subUnidade = SUB_UNIDADE_POR_UNIDADE[unidade];

  useEffect(() => {
    if (!open) return;

    if (initialData) {
      setNome(initialData.nome);
      const total = initialData.pesoTotalKg || initialData.pesoUnitarioKg * initialData.quantidadePacotes;
      setQtdSimples(String(total));
      setQtdComposta(splitQuantidadeComposta(total));
    } else if (sourceInsumo) {
      setNome(`${sourceInsumo.nome} (Pesado / Porcionado)`);
      const sugestao = sourceInsumo.qtd > 0 ? Math.min(5, sourceInsumo.qtd) : 0;
      setQtdSimples(sugestao > 0 ? String(sugestao) : '');
      setQtdComposta(splitQuantidadeComposta(sugestao));
    } else {
      setNome('');
      setQtdSimples('');
      setQtdComposta({ inteira: '', sub: '' });
    }
  }, [initialData, sourceInsumo, open]);

  if (!open) return null;

  const totalPesado = subUnidade
    ? Number(((parseFloat(qtdComposta.inteira) || 0) + (parseFloat(qtdComposta.sub) || 0) / 1000).toFixed(3))
    : Number((parseFloat(qtdSimples) || 0).toFixed(3));

  const custoUnitario = sourceInsumo?.custoUnitario ?? initialData?.custoPorKg ?? 0;
  const valorTotalCalculado = Number((totalPesado * custoUnitario).toFixed(2));
  const excedeEstoqueOrigem = Boolean(sourceInsumo && totalPesado > sourceInsumo.qtd);
  const excedeLimiteBanco = totalPesado > 9999999.999;
  const saldoRestanteOrigem = sourceInsumo
    ? Math.max(0, Number((sourceInsumo.qtd - totalPesado).toFixed(3)))
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || totalPesado <= 0 || excedeEstoqueOrigem || excedeLimiteBanco) return;

    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const hoje = new Date().toISOString().slice(0, 10);
    const validade = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

    setIsSubmitting(true);
    try {
      await onSubmit({
        codigo: initialData?.codigo || `PES-${Date.now().toString().slice(-4)}-${randomSuffix}`,
        nome: nome.trim(),
        categoria: initialData?.categoria || CATEGORIAS_PRODUTO_PESADO[0],
        insumoOrigemId: sourceInsumo?.id ?? initialData?.insumoOrigemId ?? null,
        insumoOrigem: sourceInsumo
          ? `${sourceInsumo.nome} (${sourceInsumo.codigo})`
          : initialData?.insumoOrigem || '',
        pesoUnitarioKg: totalPesado,
        quantidadePacotes: 1,
        pesoMinimoKg: initialData?.pesoMinimoKg ?? 0,
        custoPorKg: custoUnitario,
        dataPesagem: initialData?.dataPesagem || hoje,
        dataValidade: initialData?.dataValidade || validade,
        lote: initialData?.lote || `LT-${randomSuffix}`,
        temperatura: initialData?.temperatura || '',
        rendimentoPercentual: initialData?.rendimentoPercentual ?? 100,
        responsavel: initialData?.responsavel || 'Operador',
        observacoes: initialData?.observacoes || '',
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Portal>
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-[60] flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 p-6 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-700 border border-teal-200 flex items-center justify-center shadow-xs">
                  <Scale className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Pesar / Porcionar Insumo
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Informe quanto já está pesado, triturado ou moído
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-all cursor-pointer"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {sourceInsumo && (
                <div
                  className={`p-3 rounded-2xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                    excedeEstoqueOrigem || excedeLimiteBanco
                      ? 'bg-red-50 border-red-200 text-red-700'
                      : 'bg-teal-50/70 border-teal-200 text-teal-900'
                  }`}
                >
                  <div>
                    <strong>Disponível ({sourceInsumo.nome}):</strong>{' '}
                    <span className="font-mono font-bold">
                      {sourceInsumo.qtd} {unidade}
                    </span>
                  </div>
                  <div className="font-mono text-[11px]">
                    {excedeEstoqueOrigem
                      ? 'Quantidade maior que o estoque disponível!'
                      : excedeLimiteBanco
                      ? 'Valor máximo: 9.999.999,999'
                      : `Restará no estoque: ${saldoRestanteOrigem} ${unidade}`}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Descrição (Triturado, Moído, Porcionado...)
                </label>
                <input
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Frango Triturado"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                />
              </div>

              {subUnidade ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Quantidade ({unidade})
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max={9999999}
                        step="1"
                        required={qtdComposta.sub.trim() === ''}
                        value={qtdComposta.inteira}
                        onChange={(e) => setQtdComposta((prev) => ({ ...prev, inteira: e.target.value }))}
                        placeholder="0"
                        className="w-full px-3.5 py-2.5 pr-9 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">
                        {unidade}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      {subUnidade === 'g' ? 'Gramas (g)' : 'Mililitros (ml)'}
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max={999999}
                        step="1"
                        value={qtdComposta.sub}
                        onChange={(e) => setQtdComposta((prev) => ({ ...prev, sub: e.target.value }))}
                        placeholder="0"
                        className="w-full px-3.5 py-2.5 pr-9 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">
                        {subUnidade}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Quantidade Pesada / Porcionada ({unidade})
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0.001"
                      max={9999999.999}
                      step="0.001"
                      required
                      value={qtdSimples}
                      onChange={(e) => setQtdSimples(e.target.value)}
                      placeholder="0"
                      className="w-full px-3.5 py-2.5 pr-12 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">
                      {unidade}
                    </span>
                  </div>
                </div>
              )}

              <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl px-4 py-3 flex items-center justify-between text-xs">
                <span className="text-slate-600 font-medium">Total separado:</span>
                <strong className="text-emerald-700 font-mono">
                  {totalPesado} {unidade} ({formatCurrency(valorTotalCalculado)})
                </strong>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-bold text-xs shadow-md shadow-amber-500/20 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <X className="w-4 h-4" />
                  <span>Cancelar</span>
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting || excedeEstoqueOrigem || excedeLimiteBanco || totalPesado <= 0}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 active:scale-95 transition-all cursor-pointer disabled:opacity-50 flex items-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Salvando...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Confirmar Pesagem</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    </Portal>
  );
}
