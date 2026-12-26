'use client';

import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Package,
  X,
  Save,
  Loader2,
} from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import type { Insumo } from '../../types';

interface QuickStockModalProps {
  open: boolean;
  insumo: Insumo | null;
  onClose: () => void;
  onConfirm: (delta: number) => Promise<void> | void;
}

const SUB_UNIDADE_POR_UNIDADE: Record<string, string> = {
  kg: 'g',
  KG: 'g',
  L: 'ml',
  l: 'ml',
};

interface AtalhoMovimentacao {
  label: string;
  valor: number;
  inteira: string;
  sub: string;
}

export function QuickStockModal({
  open,
  insumo,
  onClose,
  onConfirm,
}: QuickStockModalProps) {
  const [tipo, setTipo] = useState<'entrada' | 'saida'>('entrada');
  const [quantidade, setQuantidade] = useState<string>('');
  const [qtdComposta, setQtdComposta] = useState<{ inteira: string; sub: string }>({
    inteira: '',
    sub: '',
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setQuantidade('');
      setQtdComposta({ inteira: '', sub: '' });
      setTipo('entrada');
    }
  }, [open, insumo?.id]);

  if (!insumo) return null;

  const subUnidade = SUB_UNIDADE_POR_UNIDADE[insumo.unidade];
  const qtdAtual = Number(insumo.qtd.toFixed(3));

  const inteiraNum = Math.max(0, parseFloat(qtdComposta.inteira) || 0);
  const subNum = Math.max(0, parseFloat(qtdComposta.sub) || 0);
  const valorQtd = subUnidade
    ? Number((inteiraNum + subNum / 1000).toFixed(3))
    : Number((Math.max(0, parseFloat(quantidade) || 0)).toFixed(3));

  const delta = tipo === 'entrada' ? valorQtd : -valorQtd;
  const saldoCalculado = Number((qtdAtual + delta).toFixed(3));
  const excedeSaldo = tipo === 'saida' && valorQtd > qtdAtual;
  const excedeLimite =
    valorQtd > 9999999.999 || (tipo === 'entrada' && saldoCalculado > 9999999.999);
  const novoSaldo = Math.max(0, saldoCalculado);
  const passaraParaNormal =
    valorQtd > 0 && !excedeSaldo && qtdAtual <= insumo.min && novoSaldo > insumo.min;
  const passaraParaBaixo =
    valorQtd > 0 && !excedeSaldo && qtdAtual > insumo.min && novoSaldo <= insumo.min;

  const updateQtdComposta = (parte: 'inteira' | 'sub', valor: string) => {
    if (valor !== '' && Number(valor) < 0) return;
    setQtdComposta((prev) => ({ ...prev, [parte]: valor }));
  };

  const atalhos: AtalhoMovimentacao[] = subUnidade
    ? tipo === 'entrada'
      ? [
          { label: `500 ${subUnidade}`, valor: 0.5, inteira: '', sub: '500' },
          { label: `1 ${insumo.unidade}`, valor: 1, inteira: '1', sub: '' },
          { label: `5 ${insumo.unidade}`, valor: 5, inteira: '5', sub: '' },
          { label: `10 ${insumo.unidade}`, valor: 10, inteira: '10', sub: '' },
          { label: `20 ${insumo.unidade}`, valor: 20, inteira: '20', sub: '' },
        ]
      : [
          { label: `100 ${subUnidade}`, valor: 0.1, inteira: '', sub: '100' },
          { label: `250 ${subUnidade}`, valor: 0.25, inteira: '', sub: '250' },
          { label: `500 ${subUnidade}`, valor: 0.5, inteira: '', sub: '500' },
          { label: `1 ${insumo.unidade}`, valor: 1, inteira: '1', sub: '' },
          { label: `5 ${insumo.unidade}`, valor: 5, inteira: '5', sub: '' },
        ]
    : (tipo === 'entrada' ? [5, 10, 20, 50] : [1, 2, 5, 10]).map((val) => ({
        label: `${val} ${insumo.unidade}`,
        valor: val,
        inteira: String(val),
        sub: '',
      }));

  const handleFastAdd = (atalho: AtalhoMovimentacao) => {
    if (subUnidade) {
      setQtdComposta({ inteira: atalho.inteira, sub: atalho.sub });
    } else {
      setQuantidade(String(atalho.valor));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (valorQtd <= 0 || excedeSaldo || excedeLimite) return;

    setIsSaving(true);
    try {
      await onConfirm(delta);
      onClose();
    } catch {
      // Erro já exibido pelo componente pai; mantém o modal aberto para ajuste
    } finally {
      setIsSaving(false);
    }
  };

  const formatMovimentacaoResumo = () => {
    if (valorQtd <= 0) return `0 ${insumo.unidade}`;
    const sinal = tipo === 'entrada' ? '+' : '-';
    if (subUnidade && valorQtd < 1) {
      return `${sinal}${valorQtd} ${insumo.unidade} (${Math.round(valorQtd * 1000)} ${subUnidade})`;
    }
    return `${sinal}${valorQtd} ${insumo.unidade}`;
  };

  return (
    <Portal>
      <AnimatePresence>
        {open && (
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
            aria-labelledby="quick-stock-title"
            initial={{ scale: 0.95, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 border border-slate-200"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-slate-100 text-slate-800 flex items-center justify-center border border-slate-200 shrink-0">
                  <Package className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <h3
                    id="quick-stock-title"
                    className="text-base font-black text-slate-900"
                  >
                    Movimentar Estoque
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {insumo.nome} ({insumo.unidade})
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Alternador: Entrada (+) vs Saída (-) */}
            <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1.5 rounded-2xl">
              <button
                type="button"
                onClick={() => setTipo('entrada')}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  tipo === 'entrada'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ArrowUpRight className="w-4 h-4" />
                <span>Entrada (+)</span>
              </button>
              <button
                type="button"
                onClick={() => setTipo('saida')}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  tipo === 'saida'
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ArrowDownRight className="w-4 h-4" />
                <span>Saída / Baixa (-)</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Campo Quantidade (Composto kg+g / L+ml igual ao Modal Principal, ou simples) */}
              <div>
                <label
                  htmlFor="quick-quantidade"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  Quantidade a {tipo === 'entrada' ? 'adicionar' : 'dar baixa'}{' '}
                  ({subUnidade ? `${insumo.unidade} / ${subUnidade}` : insumo.unidade})
                </label>

                {subUnidade ? (
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="relative">
                        <input
                          id="quick-quantidade"
                          type="number"
                          min={0}
                          max={9999999}
                          step="1"
                          value={qtdComposta.inteira}
                          onChange={(e) => updateQtdComposta('inteira', e.target.value)}
                          placeholder="0"
                          autoFocus
                          required={qtdComposta.sub.trim() === ''}
                          className="w-full px-4 py-3 pr-11 rounded-2xl border border-slate-200 text-base font-black font-mono focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/10 bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 transition-all"
                        />
                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 font-bold text-xs text-slate-400 pointer-events-none">
                          {insumo.unidade}
                        </span>
                      </div>

                      <div className="relative">
                        <input
                          id="quick-quantidade-sub"
                          type="number"
                          min={0}
                          max={999999}
                          step="1"
                          value={qtdComposta.sub}
                          onChange={(e) => updateQtdComposta('sub', e.target.value)}
                          placeholder="0"
                          aria-label={`Quantidade em ${subUnidade}`}
                          className="w-full px-4 py-3 pr-11 rounded-2xl border border-slate-200 text-base font-black font-mono focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/10 bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 transition-all"
                        />
                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 font-bold text-xs text-slate-400 pointer-events-none">
                          {subUnidade}
                        </span>
                      </div>
                    </div>

                    {valorQtd > 0 && (
                      <p className="text-[11px] text-slate-400 font-mono pl-1">
                        Total: {valorQtd.toLocaleString('pt-BR', { maximumFractionDigits: 3 })} {insumo.unidade}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="relative">
                    <input
                      id="quick-quantidade"
                      type="number"
                      step="0.001"
                      min="0.001"
                      value={quantidade}
                      onChange={(e) => setQuantidade(e.target.value)}
                      placeholder="0"
                      autoFocus
                      className="w-full px-4 py-3 pr-12 rounded-2xl border border-slate-200 text-base font-black font-mono focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/10 bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 transition-all"
                      required
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 font-bold text-xs text-slate-400">
                      {insumo.unidade}
                    </span>
                  </div>
                )}
              </div>

              {/* Botões de atalho rápido */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase mr-0.5">
                  Atalhos:
                </span>
                {atalhos.map((atalho) => (
                  <button
                    key={atalho.label}
                    type="button"
                    onClick={() => handleFastAdd(atalho)}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                  >
                    {tipo === 'entrada' ? `+${atalho.label}` : `-${atalho.label}`}
                  </button>
                ))}
              </div>

              {/* Caixa de Pré-visualização do Saldo */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500 font-medium">Estoque Atual:</span>
                  <span className="font-bold font-mono text-slate-800">
                    {qtdAtual} {insumo.unidade}
                  </span>
                </div>

                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500 font-medium">Movimentação:</span>
                  <span
                    className={`font-black font-mono ${
                      tipo === 'entrada' ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {formatMovimentacaoResumo()}
                  </span>
                </div>

                <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-sm">
                  <span className="font-bold text-slate-900">Novo Saldo Previsto:</span>
                  <span className="font-black font-mono text-base text-slate-900">
                    {novoSaldo} {insumo.unidade}
                  </span>
                </div>

                {excedeSaldo && (
                  <p className="text-[11px] font-bold text-red-600 flex items-center gap-1 pt-1">
                    <span>
                      ⚠️ Saldo insuficiente! Disponível em estoque: {qtdAtual} {insumo.unidade}.
                    </span>
                  </p>
                )}

                {excedeLimite && (
                  <p className="text-[11px] font-bold text-red-600 flex items-center gap-1 pt-1">
                    <span>⚠️ Quantidade excede o limite máximo permitido (9.999.999,999).</span>
                  </p>
                )}

                {passaraParaNormal && (
                  <p className="text-[11px] font-bold text-emerald-600 flex items-center gap-1 pt-1">
                    <Check className="w-3.5 h-3.5" />
                    <span>Estoque sairá do nível crítico e voltará a ficar normal!</span>
                  </p>
                )}

                {passaraParaBaixo && (
                  <p className="text-[11px] font-bold text-red-600 flex items-center gap-1 pt-1">
                    <span>⚠️ Atenção: Saldo ficará abaixo do mínimo ({insumo.min} {insumo.unidade}).</span>
                  </p>
                )}
              </div>

              {/* Botões de Ação */}
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-[0.98] text-white text-xs font-bold shadow-md shadow-amber-500/20 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <X className="w-4 h-4" />
                  <span>Cancelar</span>
                </button>
                <button
                  type="submit"
                  disabled={isSaving || valorQtd <= 0 || excedeSaldo || excedeLimite}
                  className="px-5 py-2.5 rounded-xl text-white text-xs font-bold shadow-md transition-all cursor-pointer disabled:opacity-50 flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20 active:scale-[0.98]"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Gravando...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Confirmar Movimentação</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  </Portal>
  );
}
