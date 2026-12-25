'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Boxes,
  Calendar,
  DollarSign,
  Scale,
  Sparkles,
  Thermometer,
  User,
  X,
  Save,
  Loader2,
} from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { CustomSelect } from '@/components/ui/CustomSelect';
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

function splitKgGramas(valorKg: number): { kg: string; g: string } {
  if (!valorKg || valorKg <= 0) return { kg: '', g: '' };
  let kg = Math.floor(valorKg);
  let g = Math.round((valorKg - kg) * 1000);
  if (g >= 1000) {
    kg += 1;
    g = 0;
  }
  return { kg: String(kg), g: g > 0 ? String(g) : '' };
}

export function AddProdutoPesadoModal({
  open,
  initialData,
  sourceInsumo,
  insumosDisponiveis = [],
  onClose,
  onSubmit,
}: AddProdutoPesadoModalProps) {
  const [nome, setNome] = useState('');
  const [codigo, setCodigo] = useState('');
  const [categoria, setCategoria] = useState<string>(CATEGORIAS_PRODUTO_PESADO[0]);
  const [insumoOrigem, setInsumoOrigem] = useState('');
  const [pesoKg, setPesoKg] = useState('5');
  const [pesoG, setPesoG] = useState('');
  const [custoPorKg, setCustoPorKg] = useState('32.90');
  const [lote, setLote] = useState('');
  const [dataPesagem, setDataPesagem] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [dataValidade, setDataValidade] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  });
  const [rendimentoPercentual, setRendimentoPercentual] = useState('98');
  const [temperatura, setTemperatura] = useState('1°C a 4°C (Câmara Fria)');
  const [responsavel, setResponsavel] = useState('Equipe da Cozinha');
  const [observacoes, setObservacoes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;

    if (initialData) {
      setNome(initialData.nome);
      setCodigo(initialData.codigo);
      setCategoria(initialData.categoria);
      setInsumoOrigem(initialData.insumoOrigem);
      const total = initialData.pesoTotalKg || initialData.pesoUnitarioKg * initialData.quantidadePacotes;
      const split = splitKgGramas(total);
      setPesoKg(split.kg);
      setPesoG(split.g);
      setCustoPorKg(String(initialData.custoPorKg));
      setLote(initialData.lote);
      setDataPesagem(initialData.dataPesagem);
      setDataValidade(initialData.dataValidade);
      setRendimentoPercentual(String(initialData.rendimentoPercentual || 98));
      setTemperatura(initialData.temperatura || '1°C a 4°C (Câmara Fria)');
      setResponsavel(initialData.responsavel);
      setObservacoes(initialData.observacoes || '');
    } else if (sourceInsumo) {
      const randomSuffix = Math.floor(100 + Math.random() * 900);
      setNome(`${sourceInsumo.nome} (Pesado / Porcionado)`);
      setCodigo(`PES-${randomSuffix}`);
      setCategoria(CATEGORIAS_PRODUTO_PESADO[0]);
      setInsumoOrigem(`${sourceInsumo.nome} (${sourceInsumo.codigo})`);
      const sugestao = sourceInsumo.qtd > 0 ? Math.min(5, sourceInsumo.qtd) : 0;
      const split = splitKgGramas(sugestao);
      setPesoKg(split.kg);
      setPesoG(split.g);
      setCustoPorKg(String(sourceInsumo.custoUnitario ?? 0));
      setLote(`LT-${randomSuffix}`);
      setDataPesagem(new Date().toISOString().slice(0, 10));
      const d = new Date();
      d.setDate(d.getDate() + 7);
      setDataValidade(d.toISOString().slice(0, 10));
      setRendimentoPercentual('98');
      setTemperatura('1°C a 4°C (Câmara Fria)');
      setResponsavel('Equipe de Cozinha (Manhã)');
      setObservacoes('');
    } else {
      const randomSuffix = Math.floor(100 + Math.random() * 900);
      setNome('');
      setCodigo(`PES-${randomSuffix}`);
      setCategoria(CATEGORIAS_PRODUTO_PESADO[0]);
      setInsumoOrigem(insumosDisponiveis[0] || '');
      setPesoKg('5');
      setPesoG('');
      setCustoPorKg('32.90');
      setLote(`LT-${randomSuffix}`);
      setDataPesagem(new Date().toISOString().slice(0, 10));
      const d = new Date();
      d.setDate(d.getDate() + 7);
      setDataValidade(d.toISOString().slice(0, 10));
      setRendimentoPercentual('98');
      setTemperatura('1°C a 4°C (Câmara Fria)');
      setResponsavel('Equipe de Cozinha (Manhã)');
      setObservacoes('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialData, sourceInsumo, open]);

  if (!open) return null;

  const numKg = parseFloat(pesoKg) || 0;
  const numG = parseFloat(pesoG) || 0;
  const numCusto = parseFloat(custoPorKg) || 0;
  const pesoTotalCalculado = Number((numKg + numG / 1000).toFixed(3));
  const valorTotalCalculado = Number((pesoTotalCalculado * numCusto).toFixed(2));
  const excedeEstoqueOrigem = Boolean(sourceInsumo && pesoTotalCalculado > sourceInsumo.qtd);
  const saldoRestanteOrigem = sourceInsumo
    ? Math.max(0, Number((sourceInsumo.qtd - pesoTotalCalculado).toFixed(3)))
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || pesoTotalCalculado <= 0 || excedeEstoqueOrigem) return;

    setIsSubmitting(true);
    try {
      await onSubmit({
        codigo: codigo.trim() || `PES-${Date.now().toString().slice(-3)}`,
        nome: nome.trim(),
        categoria,
        insumoOrigemId: sourceInsumo?.id ?? initialData?.insumoOrigemId ?? null,
        insumoOrigem: insumoOrigem.trim(),
        pesoUnitarioKg: pesoTotalCalculado,
        quantidadePacotes: 1,
        pesoMinimoKg: initialData?.pesoMinimoKg ?? 0,
        custoPorKg: numCusto,
        dataPesagem,
        dataValidade,
        lote: lote.trim() || `LT-${Date.now().toString().slice(-4)}`,
        temperatura: temperatura.trim(),
        rendimentoPercentual: parseFloat(rendimentoPercentual) || 100,
        responsavel: responsavel.trim(),
        observacoes: observacoes.trim(),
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
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-[60] flex items-center justify-center p-4 overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 my-auto flex flex-col max-h-[90vh] overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 p-6 sm:p-7 pb-4 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shadow-xs">
                  <Scale className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">
                    {initialData ? 'Editar Produto Pesado' : 'Registrar Nova Pesagem / Fracionamento'}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {initialData
                      ? 'Atualize os parâmetros e dados do lote pesado'
                      : 'Cadastre lotes de produtos pesados (ex: pacotes de 5kg de muçarela triturada)'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Formulário com Scroll Interno para telas de qualquer tamanho */}
            <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="flex-1 overflow-y-auto p-6 sm:p-7 pt-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Código */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Código do Lote
                  </label>
                  <input
                    type="text"
                    required
                    value={codigo}
                    onChange={(e) => setCodigo(e.target.value)}
                    placeholder="PES-009"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                {/* Nome do Produto */}
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Nome do Produto Pesado
                  </label>
                  <input
                    type="text"
                    required
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Ex: Muçarela Triturada / Ralada (Saco 5kg)"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Categoria */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Categoria
                  </label>
                  <CustomSelect
                    value={categoria}
                    onChange={(val) => setCategoria(val)}
                    options={CATEGORIAS_PRODUTO_PESADO.map((cat) => ({ value: cat, label: cat }))}
                    fullWidth
                    className="w-full bg-slate-50 border-slate-200 text-slate-900 text-xs py-2"
                    activeColorClass="bg-slate-50 border-slate-200 text-slate-900"
                  />
                </div>

                {/* Insumo de Origem */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Insumo de Origem Fracionado
                  </label>
                  <input
                    type="text"
                    required
                    value={insumoOrigem}
                    onChange={(e) => setInsumoOrigem(e.target.value)}
                    placeholder="Ex: Muçarela em Peça (INS-002)"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Quantidade Pesada (kg + g) */}
              <div className="space-y-2">
                {sourceInsumo && (
                  <div
                    className={`p-3 rounded-2xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                      excedeEstoqueOrigem
                        ? 'bg-red-50 border-red-200 text-red-700'
                        : 'bg-teal-50/70 border-teal-200 text-teal-900'
                    }`}
                  >
                    <div>
                      <strong>Estoque atual de {sourceInsumo.nome}:</strong>{' '}
                      <span className="font-mono font-bold">
                        {sourceInsumo.qtd} {sourceInsumo.unidade}
                      </span>
                    </div>
                    <div className="font-mono text-[11px]">
                      {excedeEstoqueOrigem
                        ? 'Quantidade maior que o estoque disponível!'
                        : `Restará no estoque: ${saldoRestanteOrigem} ${sourceInsumo.unidade}`}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Quantidade Pesada (kg)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        required={pesoG.trim() === ''}
                        value={pesoKg}
                        onChange={(e) => setPesoKg(e.target.value)}
                        placeholder="5"
                        className="w-full px-3 py-2 pr-9 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">
                        kg
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Gramas (g)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={pesoG}
                        onChange={(e) => setPesoG(e.target.value)}
                        placeholder="0"
                        className="w-full px-3 py-2 pr-8 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">
                        g
                      </span>
                    </div>
                  </div>

                  <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl px-3 py-2 flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-medium">Total:</span>
                    <strong className="text-emerald-700 font-mono">
                      {pesoTotalCalculado} kg ({formatCurrency(valorTotalCalculado)})
                    </strong>
                  </div>
                </div>
              </div>

              {/* Custos e Lote Sanitário */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Custo por Kg (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={custoPorKg}
                    onChange={(e) => setCustoPorKg(e.target.value)}
                    placeholder="32.90"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Código do Lote
                  </label>
                  <input
                    type="text"
                    required
                    value={lote}
                    onChange={(e) => setLote(e.target.value)}
                    placeholder="LT-MUC-2610A"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Aproveitamento / Rend. (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="100"
                    value={rendimentoPercentual}
                    onChange={(e) => setRendimentoPercentual(e.target.value)}
                    placeholder="98"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Data da Pesagem
                  </label>
                  <input
                    type="date"
                    required
                    value={dataPesagem}
                    onChange={(e) => setDataPesagem(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Data de Validade (Etiqueta)
                  </label>
                  <input
                    type="date"
                    required
                    value={dataValidade}
                    onChange={(e) => setDataValidade(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Temperatura Recomendada
                  </label>
                  <input
                    type="text"
                    value={temperatura}
                    onChange={(e) => setTemperatura(e.target.value)}
                    placeholder="Ex: 1°C a 4°C (Câmara Fria)"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Responsável / Operador
                  </label>
                  <input
                    type="text"
                    value={responsavel}
                    onChange={(e) => setResponsavel(e.target.value)}
                    placeholder="Ex: Matheus Cozinha"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Observações e Lâmina de Corte
                </label>
                <textarea
                  rows={2}
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  placeholder="Ex: Triturado em lâmina 4mm, selado a vácuo para uso na praça de montagem."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none resize-none"
                />
              </div>
            </div>

              {/* Botões de Ação Fixos no Rodapé */}
              <div className="flex items-center justify-end gap-3 p-4 sm:p-6 bg-slate-50/80 border-t border-slate-100 shrink-0">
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
                  disabled={isSubmitting || excedeEstoqueOrigem || pesoTotalCalculado <= 0}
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
                      <span>{initialData ? 'Salvar Alterações' : 'Confirmar Pesagem'}</span>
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
