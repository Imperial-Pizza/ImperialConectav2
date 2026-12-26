'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, Scale, X, Save, Loader2 } from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { CATEGORIAS_PRODUTO_PESADO } from '../../utils/constants';
import { formatCurrency } from '../../utils/format';
import type { Insumo, NovoProdutoPesado, ProdutoPesado } from '../../types';

interface AddProdutoPesadoModalProps {
  open: boolean;
  initialData?: ProdutoPesado | null;
  sourceInsumo?: Insumo | null;
  pesoPesadoAtual?: number;
  initialMode?: 'pesar' | 'saida';
  insumosDisponiveis?: string[];
  onClose: () => void;
  onSubmit: (dados: NovoProdutoPesado) => Promise<unknown> | void;
  onBaixaPesado?: (quantidade: number) => Promise<unknown> | void;
}

const SUB_UNIDADE_POR_UNIDADE: Record<string, string> = {
  kg: 'g',
  KG: 'g',
  L: 'ml',
  l: 'ml',
};

interface AtalhoPeso {
  label: string;
  valor: number;
  inteira: string;
  sub: string;
}

function splitQuantidadeComposta(valor: number): { inteira: string; sub: string } {
  if (!valor || valor <= 0) return { inteira: '', sub: '' };
  let inteira = Math.floor(valor);
  let sub = Math.round((valor - inteira) * 1000);
  if (sub >= 1000) {
    inteira += 1;
    sub = 0;
  }
  return {
    inteira: inteira > 0 ? String(inteira) : '',
    sub: sub > 0 ? String(sub) : '',
  };
}

export function AddProdutoPesadoModal({
  open,
  initialData,
  sourceInsumo,
  pesoPesadoAtual = 0,
  initialMode = 'pesar',
  onClose,
  onSubmit,
  onBaixaPesado,
}: AddProdutoPesadoModalProps) {
  const [modo, setModo] = useState<'pesar' | 'saida'>('pesar');
  const [nome, setNome] = useState('');
  const [qtdSimples, setQtdSimples] = useState('');
  const [qtdComposta, setQtdComposta] = useState({ inteira: '', sub: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const unidade = sourceInsumo?.unidade || 'kg';
  const subUnidade = SUB_UNIDADE_POR_UNIDADE[unidade];
  const pesoDisponivelPesado = Number(pesoPesadoAtual.toFixed(3));
  const permiteSaida = Boolean(!initialData && sourceInsumo && onBaixaPesado);

  useEffect(() => {
    if (!open) return;

    const modoInicial = permiteSaida ? initialMode : 'pesar';
    setModo(modoInicial);

    if (initialData) {
      setNome(initialData.nome);
      const total = initialData.pesoTotalKg || initialData.pesoUnitarioKg * initialData.quantidadePacotes;
      setQtdSimples(String(total));
      setQtdComposta(splitQuantidadeComposta(total));
    } else if (sourceInsumo) {
      setNome(`${sourceInsumo.nome} (Pesado / Porcionado)`);
      setQtdSimples('');
      setQtdComposta({ inteira: '', sub: '' });
    } else {
      setNome('');
      setQtdSimples('');
      setQtdComposta({ inteira: '', sub: '' });
    }
  }, [initialData, sourceInsumo, open, initialMode, permiteSaida]);

  if (!open) return null;

  const handleTrocarModo = (novoModo: 'pesar' | 'saida') => {
    if (novoModo === modo) return;
    setModo(novoModo);
    setQtdSimples('');
    setQtdComposta({ inteira: '', sub: '' });
  };

  const updateQtdComposta = (parte: 'inteira' | 'sub', valor: string) => {
    if (valor !== '' && Number(valor) < 0) return;
    setQtdComposta((prev) => ({ ...prev, [parte]: valor }));
  };

  const totalPesado = subUnidade
    ? Number(
        (
          Math.max(0, parseFloat(qtdComposta.inteira) || 0) +
          Math.max(0, parseFloat(qtdComposta.sub) || 0) / 1000
        ).toFixed(3)
      )
    : Number((Math.max(0, parseFloat(qtdSimples) || 0)).toFixed(3));

  const custoUnitario = sourceInsumo?.custoUnitario ?? initialData?.custoPorKg ?? 0;
  const valorTotalCalculado = Number((totalPesado * custoUnitario).toFixed(2));

  // Validações para Pesar / Separar (+)
  const qtdEstoqueBruto = Number((sourceInsumo?.qtd ?? 0).toFixed(3));
  const excedeEstoqueOrigem = Boolean(
    modo === 'pesar' && sourceInsumo && totalPesado > qtdEstoqueBruto
  );
  const saldoRestanteOrigem = sourceInsumo
    ? Math.max(0, Number((qtdEstoqueBruto - totalPesado).toFixed(3)))
    : null;

  // Validações para Saída / Baixa (-)
  const semSaldoPesado = modo === 'saida' && pesoDisponivelPesado <= 0;
  const excedeSaldoPesado = modo === 'saida' && totalPesado > pesoDisponivelPesado;
  const saldoRestantePesado = Math.max(
    0,
    Number((pesoDisponivelPesado - totalPesado).toFixed(3))
  );

  const excedeLimiteBanco = totalPesado > 9999999.999;

  const atalhos: AtalhoPeso[] = subUnidade
    ? modo === 'pesar'
      ? [
          { label: `500 ${subUnidade}`, valor: 0.5, inteira: '', sub: '500' },
          { label: `1 ${unidade}`, valor: 1, inteira: '1', sub: '' },
          { label: `2 ${unidade}`, valor: 2, inteira: '2', sub: '' },
          { label: `5 ${unidade}`, valor: 5, inteira: '5', sub: '' },
          { label: `10 ${unidade}`, valor: 10, inteira: '10', sub: '' },
        ]
      : [
          { label: `100 ${subUnidade}`, valor: 0.1, inteira: '', sub: '100' },
          { label: `250 ${subUnidade}`, valor: 0.25, inteira: '', sub: '250' },
          { label: `500 ${subUnidade}`, valor: 0.5, inteira: '', sub: '500' },
          { label: `1 ${unidade}`, valor: 1, inteira: '1', sub: '' },
          { label: `5 ${unidade}`, valor: 5, inteira: '5', sub: '' },
        ]
    : [1, 2, 5, 10].map((val) => ({
        label: `${val} ${unidade}`,
        valor: val,
        inteira: String(val),
        sub: '',
      }));

  const aplicarAtalho = (atalho: AtalhoPeso) => {
    if (subUnidade) {
      setQtdComposta({ inteira: atalho.inteira, sub: atalho.sub });
    } else {
      setQtdSimples(String(atalho.valor));
    }
  };

  const aplicarTudo = () => {
    if (modo === 'saida' && pesoDisponivelPesado > 0) {
      if (subUnidade) {
        setQtdComposta(splitQuantidadeComposta(pesoDisponivelPesado));
      } else {
        setQtdSimples(String(pesoDisponivelPesado));
      }
    }
  };

  const formatResumoSaida = () => {
    if (totalPesado <= 0) return `0 ${unidade}`;
    if (subUnidade && totalPesado < 1) {
      return `-${totalPesado} ${unidade} (${Math.round(totalPesado * 1000)} ${subUnidade})`;
    }
    return `-${totalPesado} ${unidade}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totalPesado <= 0 || excedeLimiteBanco) return;

    if (modo === 'saida') {
      if (!onBaixaPesado || semSaldoPesado || excedeSaldoPesado) return;
      setIsSubmitting(true);
      try {
        await onBaixaPesado(totalPesado);
        onClose();
      } catch {
        // Erro exibido no componente pai; mantém modal aberto para correção
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (!nome.trim() || excedeEstoqueOrigem) return;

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
    } catch {
      // Erro exibido no componente pai
    } finally {
      setIsSubmitting(false);
    }
  };

  const isSubmitDisabled =
    isSubmitting ||
    totalPesado <= 0 ||
    excedeLimiteBanco ||
    (modo === 'pesar' ? !nome.trim() || excedeEstoqueOrigem : semSaldoPesado || excedeSaldoPesado);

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
                <div
                  className={`w-10 h-10 rounded-2xl border flex items-center justify-center shadow-xs transition-colors ${
                    modo === 'saida'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-teal-50 text-teal-700 border-teal-200'
                  }`}
                >
                  <Scale className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    {modo === 'saida'
                      ? 'Saída / Baixa de Produto Pesado'
                      : 'Pesar / Porcionar Insumo'}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {modo === 'saida'
                      ? 'Registre o consumo do insumo que já estava pesado/porcionado'
                      : 'Informe quanto já está pesado, triturado ou moído'}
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
              {/* Alternador: Pesar / Separar (+) vs Saída / Baixa (-) */}
              {permiteSaida && (
                <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1.5 rounded-2xl">
                  <button
                    type="button"
                    onClick={() => handleTrocarModo('pesar')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      modo === 'pesar'
                        ? 'bg-teal-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ArrowUpRight className="w-4 h-4" />
                    <span>Pesar / Separar (+)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTrocarModo('saida')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      modo === 'saida'
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ArrowDownRight className="w-4 h-4" />
                    <span>Saída / Baixa (-)</span>
                    {pesoDisponivelPesado > 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono ${
                          modo === 'saida'
                            ? 'bg-white/20 text-white'
                            : 'bg-teal-100 text-teal-800'
                        }`}
                      >
                        {pesoDisponivelPesado} {unidade}
                      </span>
                    )}
                  </button>
                </div>
              )}

              {/* Banner informativo de saldo conforme o modo */}
              {sourceInsumo && modo === 'pesar' && (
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
                      {qtdEstoqueBruto} {unidade}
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

              {sourceInsumo && modo === 'saida' && (
                <div
                  className={`p-3 rounded-2xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                    semSaldoPesado || excedeSaldoPesado || excedeLimiteBanco
                      ? 'bg-red-50 border-red-200 text-red-700'
                      : 'bg-amber-50/80 border-amber-200 text-amber-900'
                  }`}
                >
                  <div>
                    <strong>Pesado disponível ({sourceInsumo.nome}):</strong>{' '}
                    <span className="font-mono font-bold">
                      {pesoDisponivelPesado} {unidade}
                    </span>
                  </div>
                  <div className="font-mono text-[11px]">
                    {semSaldoPesado
                      ? 'Nenhum saldo pesado para dar baixa'
                      : excedeSaldoPesado
                      ? 'Maior que o saldo pesado disponível!'
                      : `Restará pesado: ${saldoRestantePesado} ${unidade}`}
                  </div>
                </div>
              )}

              {/* Campo Descrição (somente ao pesar/separar novo lote) */}
              {modo === 'pesar' && (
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
              )}

              {/* Campos de Quantidade (Composto kg+g / L+ml ou simples) */}
              {subUnidade ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      {modo === 'saida'
                        ? `Saída em (${unidade})`
                        : `Quantidade (${unidade})`}
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max={9999999}
                        step="1"
                        required={qtdComposta.sub.trim() === ''}
                        value={qtdComposta.inteira}
                        onChange={(e) => updateQtdComposta('inteira', e.target.value)}
                        placeholder="0"
                        autoFocus
                        className="w-full px-3.5 py-2.5 pr-9 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400 pointer-events-none">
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
                        onChange={(e) => updateQtdComposta('sub', e.target.value)}
                        placeholder="0"
                        className="w-full px-3.5 py-2.5 pr-9 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400 pointer-events-none">
                        {subUnidade}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    {modo === 'saida'
                      ? `Quantidade a dar baixa (${unidade})`
                      : `Quantidade Pesada / Porcionada (${unidade})`}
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
                      autoFocus
                      className="w-full px-3.5 py-2.5 pr-12 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400 pointer-events-none">
                      {unidade}
                    </span>
                  </div>
                </div>
              )}

              {/* Atalhos rápidos */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase mr-0.5">
                  Atalhos:
                </span>
                {atalhos.map((atalho) => (
                  <button
                    key={atalho.label}
                    type="button"
                    onClick={() => aplicarAtalho(atalho)}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                  >
                    {modo === 'pesar' ? `+${atalho.label}` : `-${atalho.label}`}
                  </button>
                ))}
                {modo === 'saida' && pesoDisponivelPesado > 0 && (
                  <button
                    type="button"
                    onClick={aplicarTudo}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-100 hover:bg-amber-200 text-amber-800 transition-colors cursor-pointer"
                  >
                    Tudo ({pesoDisponivelPesado} {unidade})
                  </button>
                )}
              </div>

              {/* Resumo conforme o modo */}
              {modo === 'pesar' ? (
                <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl px-4 py-3 flex items-center justify-between text-xs">
                  <span className="text-slate-600 font-medium">Total separado:</span>
                  <strong className="text-emerald-700 font-mono">
                    {totalPesado} {unidade} ({formatCurrency(valorTotalCalculado)})
                  </strong>
                </div>
              ) : (
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Saldo Pesado Atual:</span>
                    <span className="font-bold font-mono text-slate-800">
                      {pesoDisponivelPesado} {unidade}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Saída / Baixa:</span>
                    <span className="font-black font-mono text-amber-600">
                      {formatResumoSaida()} ({formatCurrency(valorTotalCalculado)})
                    </span>
                  </div>

                  <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-sm">
                    <span className="font-bold text-slate-900">Novo Saldo Pesado:</span>
                    <span className="font-black font-mono text-base text-slate-900">
                      {saldoRestantePesado} {unidade}
                    </span>
                  </div>
                </div>
              )}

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
                  disabled={isSubmitDisabled}
                  className={`px-5 py-2.5 rounded-xl text-white font-bold text-xs shadow-md active:scale-95 transition-all cursor-pointer disabled:opacity-50 flex items-center gap-2 ${
                    modo === 'saida'
                      ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                      : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                  }`}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Salvando...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>
                        {modo === 'saida' ? 'Confirmar Saída' : 'Confirmar Pesagem'}
                      </span>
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
