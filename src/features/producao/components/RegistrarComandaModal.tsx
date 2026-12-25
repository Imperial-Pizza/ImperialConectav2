'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Flame,
  Heart,
  Lightbulb,
  Minus,
  Package,
  Plus,
  Save,
  Sparkles,
  Utensils,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Portal } from '@/components/ui/Portal';
import type {
  Comanda,
  ComandaFormPayload,
  Montador,
  ProdutosEspeciais,
  SequenciaComandas,
} from '../types';
import {
  calcularEquivalencia,
  EMPTY_ESPECIAIS,
  PRODUTOS_ESPECIAIS_CONFIG,
} from '../utils/equivalencia';
import { parseNumerosComanda } from '../utils/sequencia';

interface RegistrarComandaModalProps {
  open: boolean;
  editingComanda: Comanda | null;
  montadores: Montador[];
  sequencia: SequenciaComandas;
  onClose: () => void;
  onCreate: (payload: ComandaFormPayload) => Promise<unknown>;
  onUpdate: (
    id: string,
    patch: Partial<Pick<Comanda, 'montadorId' | 'montadorNome' | 'qtdPizzas' | 'observacao' | 'especiais'>>,
  ) => Promise<unknown>;
}

const ESPECIAL_ICONS: Record<keyof ProdutosEspeciais, typeof Zap> = {
  vulcao: Zap,
  esfirras: Sparkles,
  doce: Heart,
  batataRecheada: Lightbulb,
  macarrao: Utensils,
  recheios: Package,
};

export function RegistrarComandaModal({
  open,
  editingComanda,
  montadores,
  sequencia,
  onClose,
  onCreate,
  onUpdate,
}: RegistrarComandaModalProps) {
  const isEditing = Boolean(editingComanda);

  const [montadorId, setMontadorId] = useState('');
  const [numeroInput, setNumeroInput] = useState('');
  const [qtdPizzas, setQtdPizzas] = useState(1);
  const [observacao, setObservacao] = useState('');
  const [jaEntrouForno, setJaEntrouForno] = useState(false);
  const [especiais, setEspeciais] = useState<ProdutosEspeciais>(EMPTY_ESPECIAIS);
  const [saving, setSaving] = useState(false);
  const numeroInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    if (editingComanda) {
      setMontadorId(editingComanda.montadorId);
      setNumeroInput(String(editingComanda.numero));
      setQtdPizzas(editingComanda.qtdPizzas);
      setObservacao(editingComanda.observacao ?? '');
      setJaEntrouForno(editingComanda.status === 'no_forno');
      setEspeciais({ ...editingComanda.especiais });
    } else {
      setMontadorId('');
      setNumeroInput('');
      setQtdPizzas(1);
      setObservacao('');
      setJaEntrouForno(false);
      setEspeciais({ ...EMPTY_ESPECIAIS });
    }
  }, [open, editingComanda]);

  const numerosSelecionados = useMemo(
    () => parseNumerosComanda(numeroInput),
    [numeroInput],
  );

  const { especiaisEquiv, pontosRanking } = useMemo(
    () => calcularEquivalencia(qtdPizzas, especiais),
    [qtdPizzas, especiais],
  );

  if (!open) return null;

  const toggleChipNumero = (num: number) => {
    if (isEditing) return;
    const current = parseNumerosComanda(numeroInput);
    const next = current.includes(num)
      ? current.filter((n) => n !== num)
      : [...current, num];
    setNumeroInput(next.join(', '));
  };

  const handleEspecialChange = (key: keyof ProdutosEspeciais, value: string) => {
    const parsed = Math.max(0, Number.parseInt(value || '0', 10) || 0);
    setEspeciais((prev) => ({ ...prev, [key]: parsed }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const montador = montadores.find((m) => m.id === montadorId);
    if (!montador) {
      toast.error('Selecione o montador responsável.');
      return;
    }

    if (isEditing && editingComanda) {
      setSaving(true);
      try {
        await onUpdate(editingComanda.id, {
          montadorId: montador.id,
          montadorNome: montador.nome,
          qtdPizzas,
          observacao: observacao.trim() || undefined,
          especiais,
        });
        onClose();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Erro ao atualizar comanda');
      } finally {
        setSaving(false);
      }
      return;
    }

    const numeros = parseNumerosComanda(numeroInput);
    if (numeros.length === 0) {
      toast.error('Informe ao menos um número de comanda válido.');
      return;
    }

    setSaving(true);
    try {
      await onCreate({
        numeros,
        montadorId: montador.id,
        montadorNome: montador.nome,
        qtdPizzas,
        jaEntrouForno,
        observacao: observacao.trim() || undefined,
        especiais,
      });

      // Mantém a janela aberta para registros em sequência, limpando os campos do próximo item
      setNumeroInput('');
      setQtdPizzas(1);
      setObservacao('');
      setJaEntrouForno(false);
      setEspeciais({ ...EMPTY_ESPECIAIS });
      setTimeout(() => numeroInputRef.current?.focus(), 0);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao registrar comanda');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-3 sm:p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="registrar-comanda-title"
          className="w-full max-w-2xl max-h-[92vh] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-4 shrink-0">
            <div>
              <h2
                id="registrar-comanda-title"
                className="text-lg font-bold text-slate-900"
              >
                {isEditing
                  ? `Editar comanda #${editingComanda?.numero}`
                  : 'Registrar nova comanda'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isEditing
                  ? 'Ajuste montador, quantidades ou produtos especiais.'
                  : 'A janela fica aberta para registros em sequência.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar janela"
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable Body */}
          <form
            id="form-registrar-comanda"
            onSubmit={handleSubmit}
            className="flex-1 overflow-y-auto px-6 py-5 space-y-5"
          >
            {/* Montador */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Montador responsável
              </label>
              <select
                value={montadorId}
                onChange={(e) => setMontadorId(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-white border-2 border-blue-500/80 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
              >
                <option value="">Selecione o montador</option>
                {montadores.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nome}
                  </option>
                ))}
              </select>
            </div>

            {/* Nº da Comanda + Qtd. Pizzas */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  N° da comanda
                </label>
                <input
                  ref={numeroInputRef}
                  type="text"
                  disabled={isEditing}
                  value={numeroInput}
                  onChange={(e) => setNumeroInput(e.target.value)}
                  placeholder="Ex.: 7, 8, 9"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Qtd. de pizzas
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQtdPizzas((q) => Math.max(0, q - 1))}
                    aria-label="Diminuir quantidade de pizzas"
                    className="w-11 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <div className="flex-1 h-11 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-base font-bold text-slate-900 tabular-nums">
                    {qtdPizzas}
                  </div>
                  <button
                    type="button"
                    onClick={() => setQtdPizzas((q) => q + 1)}
                    aria-label="Aumentar quantidade de pizzas"
                    className="w-11 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Quick-pick de comandas */}
            {!isEditing && (
              <div className="rounded-2xl border border-blue-200/80 bg-blue-50/40 p-4 space-y-3">
                {sequencia.faltantes.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-700">
                      Comandas próximas que faltam
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {sequencia.faltantes.map((num) => {
                        const selected = numerosSelecionados.includes(num);
                        return (
                          <button
                            key={num}
                            type="button"
                            onClick={() => toggleChipNumero(num)}
                            className={`min-w-[44px] h-10 px-3 rounded-xl text-sm font-bold tabular-nums transition-all cursor-pointer ${
                              selected
                                ? 'bg-blue-600 text-white ring-2 ring-blue-300 shadow-sm'
                                : 'bg-slate-800 text-white hover:bg-slate-700 border border-slate-900 shadow-xs'
                            }`}
                          >
                            {num}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700">
                    Sequência seguinte
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {sequencia.seguintes.map((num) => {
                      const selected = numerosSelecionados.includes(num);
                      return (
                        <button
                          key={num}
                          type="button"
                          onClick={() => toggleChipNumero(num)}
                          className={`min-w-[48px] h-10 px-3 rounded-xl text-sm font-bold tabular-nums transition-all cursor-pointer ${
                            selected
                              ? 'bg-blue-600 text-white ring-2 ring-blue-300 shadow-sm'
                              : 'bg-white text-slate-800 border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 shadow-2xs'
                          }`}
                        >
                          {num}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Observação */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Observação <span className="font-normal lowercase text-slate-400">(opcional)</span>
              </label>
              <textarea
                rows={2}
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                placeholder="Ex.: sem cebola, prioridade, pizza dividida..."
                className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
            </div>

            {/* Toggle já entrou no forno */}
            {!isEditing && (
              <button
                type="button"
                onClick={() => setJaEntrouForno((v) => !v)}
                aria-pressed={jaEntrouForno}
                className={`w-full rounded-2xl border p-3.5 flex items-center justify-between gap-3 text-left transition-all cursor-pointer ${
                  jaEntrouForno
                    ? 'bg-orange-50/70 border-orange-300'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center border ${
                      jaEntrouForno
                        ? 'bg-orange-100 text-orange-600 border-orange-200'
                        : 'bg-slate-50 text-slate-500 border-slate-200'
                    }`}
                  >
                    <Flame className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      A comanda já entrou no forno
                    </p>
                    <p className="text-xs text-slate-500">
                      Marque se a pizza já está assando
                    </p>
                  </div>
                </div>
                <span
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
                    jaEntrouForno ? 'bg-orange-500 justify-end' : 'bg-slate-200 justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
                </span>
              </button>
            )}

            {/* Produtos Especiais */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Produtos especiais
                  </h3>
                  <p className="text-xs text-slate-500">
                    Equivalência aplicada automaticamente ao ranking
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200/70 text-xs font-bold tabular-nums">
                  {especiaisEquiv} equiv.
                </span>
              </div>

              <div className="space-y-2">
                {PRODUTOS_ESPECIAIS_CONFIG.map((cfg) => {
                  const Icon = ESPECIAL_ICONS[cfg.key];
                  return (
                    <div
                      key={cfg.key}
                      className={`rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                        cfg.destaqueAlerta
                          ? 'border-red-200 bg-red-50/35'
                          : 'border-slate-200/90 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-500 flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {cfg.label}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {cfg.regraLabel}
                          </p>
                        </div>
                      </div>

                      <input
                        type="number"
                        min={0}
                        value={especiais[cfg.key]}
                        onChange={(e) => handleEspecialChange(cfg.key, e.target.value)}
                        aria-label={`Quantidade de ${cfg.label}`}
                        className="w-20 h-10 px-2.5 rounded-xl border border-slate-200 bg-white text-center text-sm font-bold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </form>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
            <div className="text-xs text-slate-500 tabular-nums">
              {!isEditing && (
                <span>
                  <strong className="text-slate-800">{numerosSelecionados.length || 0}</strong>{' '}
                  {numerosSelecionados.length === 1 ? 'comanda' : 'comandas'} ·{' '}
                  <strong className="text-slate-800">{pontosRanking}</strong> pts/comanda
                </span>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition-colors cursor-pointer"
            >
              <XCircle className="w-4 h-4" />
              <span>Cancelar</span>
            </button>

            <button
              type="submit"
              form="form-registrar-comanda"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Salvando...' : 'Salvar comanda'}</span>
            </button>
            </div>
          </div>
        </div>
      </div>
    </Portal>
  );
}
