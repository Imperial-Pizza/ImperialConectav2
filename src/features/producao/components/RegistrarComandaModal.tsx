'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Heart,
  Lightbulb,
  Minus,
  Package,
  Plus,
  Save,
  Search,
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
} from '../types';
import {
  calcularEquivalencia,
  EMPTY_ESPECIAIS,
  PRODUTOS_ESPECIAIS_CONFIG,
} from '../utils/equivalencia';
import { parseNumerosComanda } from '../utils/sequencia';

const LAST_MONTADOR_STORAGE_KEY = 'imperial_producao_ultimo_montador_id';

interface RegistrarComandaModalProps {
  open: boolean;
  editingComanda: Comanda | null;
  montadores: Montador[];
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
  onClose,
  onCreate,
  onUpdate,
}: RegistrarComandaModalProps) {
  const isEditing = Boolean(editingComanda);

  const [montadorId, setMontadorId] = useState('');
  const [montadorBusca, setMontadorBusca] = useState('');
  const [numeroInput, setNumeroInput] = useState('');
  const [qtdPizzas, setQtdPizzas] = useState(1);
  const [especiais, setEspeciais] = useState<ProdutosEspeciais>(EMPTY_ESPECIAIS);
  const [especiaisAberto, setEspeciaisAberto] = useState(false);
  const [sessionCount, setSessionCount] = useState(0);
  const [savingMode, setSavingMode] = useState<'continue' | 'close' | null>(null);
  const numeroInputRef = useRef<HTMLInputElement>(null);

  const saving = savingMode !== null;

  useEffect(() => {
    if (!open) return;
    setMontadorBusca('');
    if (editingComanda) {
      setMontadorId(editingComanda.montadorId);
      setNumeroInput(String(editingComanda.numero));
      setQtdPizzas(editingComanda.qtdPizzas);
      setEspeciais({ ...editingComanda.especiais });
      const hasEspeciais = Object.values(editingComanda.especiais).some((v) => v > 0);
      setEspeciaisAberto(hasEspeciais);
    } else {
      let savedMontadorId = '';
      try {
        const stored = window.localStorage.getItem(LAST_MONTADOR_STORAGE_KEY) ?? '';
        if (stored && montadores.some((m) => m.id === stored)) {
          savedMontadorId = stored;
        }
      } catch {
        // Ignora indisponibilidade do localStorage
      }
      setMontadorId(savedMontadorId);
      setNumeroInput('');
      setQtdPizzas(1);
      setEspeciais({ ...EMPTY_ESPECIAIS });
      setEspeciaisAberto(false);
      setSessionCount(0);
      setTimeout(() => numeroInputRef.current?.focus(), 0);
    }
  }, [open, editingComanda, montadores]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, saving, onClose]);

  const montadoresFiltrados = useMemo(() => {
    const q = montadorBusca.trim().toLowerCase();
    if (!q) return montadores;
    return montadores.filter((m) => m.nome.toLowerCase().includes(q));
  }, [montadores, montadorBusca]);

  const montadorSelecionado = useMemo(
    () => montadores.find((m) => m.id === montadorId) ?? null,
    [montadores, montadorId],
  );

  const numerosSelecionados = useMemo(
    () => parseNumerosComanda(numeroInput),
    [numeroInput],
  );

  const { especiaisEquiv, pontosRanking } = useMemo(
    () => calcularEquivalencia(qtdPizzas, especiais),
    [qtdPizzas, especiais],
  );

  const especiaisResumo = useMemo(() => {
    return PRODUTOS_ESPECIAIS_CONFIG.filter((cfg) => especiais[cfg.key] > 0)
      .map((cfg) => `${cfg.label} ×${especiais[cfg.key]}`);
  }, [especiais]);

  if (!open) return null;

  const showMontadorSearch = montadores.length > 6;
  const numeroInvalido =
    !isEditing && numeroInput.trim().length > 0 && numerosSelecionados.length === 0;
  const canSubmit =
    Boolean(montadorSelecionado) && (isEditing || numerosSelecionados.length > 0) && !saving;

  const missingHint = !montadorSelecionado
    ? 'Selecione o montador'
    : !isEditing && numerosSelecionados.length === 0
      ? 'Informe o nº da comanda'
      : null;

  const handleSelectMontador = (id: string) => {
    const next = montadorId === id ? '' : id;
    setMontadorId(next);
    if (next) {
      try {
        window.localStorage.setItem(LAST_MONTADOR_STORAGE_KEY, next);
      } catch {
        // Ignora indisponibilidade do localStorage
      }
    }
  };

  const handleEspecialDelta = (key: keyof ProdutosEspeciais, delta: number) => {
    setEspeciais((prev) => ({
      ...prev,
      [key]: Math.max(0, (prev[key] ?? 0) + delta),
    }));
  };

  const submitComanda = async (closeAfter: boolean) => {
    if (!montadorSelecionado) {
      toast.error('Selecione o montador responsável.');
      return;
    }

    if (isEditing && editingComanda) {
      setSavingMode('close');
      try {
        await onUpdate(editingComanda.id, {
          montadorId: montadorSelecionado.id,
          montadorNome: montadorSelecionado.nome,
          qtdPizzas,
          especiais,
        });
        toast.success(`Comanda #${editingComanda.numero} atualizada.`);
        onClose();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Erro ao atualizar comanda');
      } finally {
        setSavingMode(null);
      }
      return;
    }

    if (numerosSelecionados.length === 0) {
      toast.error('Informe ao menos um número de comanda válido.');
      return;
    }

    setSavingMode(closeAfter ? 'close' : 'continue');
    try {
      await onCreate({
        numeros: numerosSelecionados,
        montadorId: montadorSelecionado.id,
        montadorNome: montadorSelecionado.nome,
        qtdPizzas,
        jaEntrouForno: false,
        especiais,
      });

      const qtdSalvas = numerosSelecionados.length;
      toast.success(
        qtdSalvas === 1
          ? `Comanda #${numerosSelecionados[0]} registrada!`
          : `${qtdSalvas} comandas registradas!`,
      );

      if (closeAfter) {
        onClose();
        return;
      }

      setSessionCount((c) => c + qtdSalvas);
      setNumeroInput('');
      setQtdPizzas(1);
      setEspeciais({ ...EMPTY_ESPECIAIS });
      setEspeciaisAberto(false);
      setTimeout(() => numeroInputRef.current?.focus(), 0);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao registrar comanda');
    } finally {
      setSavingMode(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitComanda(isEditing);
  };

  const totalPontos = numerosSelecionados.length * pontosRanking;

  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/45 backdrop-blur-xs sm:p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="registrar-comanda-title"
          className="w-full sm:max-w-2xl h-[100dvh] sm:h-auto sm:max-h-[92vh] bg-white sm:rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-5 sm:px-6 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  id="registrar-comanda-title"
                  className="text-base sm:text-lg font-bold text-slate-900"
                >
                  {isEditing
                    ? `Editar comanda #${editingComanda?.numero}`
                    : 'Registrar nova comanda'}
                </h2>
                {!isEditing && sessionCount > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold tabular-nums">
                    <Check className="w-3 h-3" />
                    {sessionCount} {sessionCount === 1 ? 'registrada' : 'registradas'}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {isEditing
                  ? 'Ajuste montador, quantidades ou produtos especiais.'
                  : 'A janela fica aberta para registros em sequência.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              aria-label="Fechar janela"
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable Body */}
          <form
            id="form-registrar-comanda"
            onSubmit={handleSubmit}
            className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4"
          >
            {/* Montador (suporta de 1 a 100+ montadores) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Montador responsável
                  {montadores.length > 6 && (
                    <span className="ml-1.5 font-semibold text-slate-400">
                      ({montadores.length})
                    </span>
                  )}
                </label>
                {montadorSelecionado && (
                  <span className="text-xs font-semibold text-blue-600 truncate max-w-[220px]">
                    Selecionado: {montadorSelecionado.nome}
                  </span>
                )}
              </div>

              {showMontadorSearch && (
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={montadorBusca}
                    onChange={(e) => setMontadorBusca(e.target.value)}
                    placeholder="Filtrar montador pelo nome..."
                    className="w-full h-9 pl-8 pr-8 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
                  />
                  {montadorBusca && (
                    <button
                      type="button"
                      onClick={() => setMontadorBusca('')}
                      aria-label="Limpar filtro de montador"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}

              {montadores.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">
                  Nenhum montador disponível.
                </p>
              ) : montadoresFiltrados.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">
                  Nenhum montador encontrado para &ldquo;{montadorBusca}&rdquo;.
                </p>
              ) : (
                <div
                  role="group"
                  aria-label="Montador responsável"
                  className={`flex flex-wrap gap-1.5 ${
                    showMontadorSearch ? 'max-h-32 overflow-y-auto pr-1' : ''
                  }`}
                >
                  {montadoresFiltrados.map((m) => {
                    const selected = montadorId === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => handleSelectMontador(m.id)}
                        className={`h-9 px-3 rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                          selected
                            ? 'bg-blue-600 text-white border-blue-600 ring-2 ring-blue-500/25 shadow-xs'
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                        <span className="truncate max-w-[160px]">{m.nome}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Nº da Comanda + Qtd. Pizzas */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  N° da comanda
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400 pointer-events-none select-none">
                    #
                  </span>
                  <input
                    ref={numeroInputRef}
                    type="text"
                    inputMode="numeric"
                    disabled={isEditing}
                    value={numeroInput}
                    onChange={(e) => setNumeroInput(e.target.value)}
                    placeholder="Ex.: 7, 8, 9"
                    className={`w-full h-11 pl-8 pr-3.5 rounded-xl border text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 disabled:opacity-60 ${
                      numeroInvalido
                        ? 'bg-red-50/50 border-red-300 focus:ring-red-500/25 focus:border-red-500'
                        : 'bg-slate-50 border-slate-200 focus:ring-blue-500/30 focus:border-blue-500'
                    }`}
                  />
                </div>
                {numeroInvalido && (
                  <p className="text-[11px] font-medium text-red-600">
                    Informe números válidos (ex.: 7, 8, 9).
                  </p>
                )}
                {!isEditing && numerosSelecionados.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {numerosSelecionados.map((num) => (
                      <span
                        key={num}
                        className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200/80 text-[11px] font-bold tabular-nums"
                      >
                        #{num}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Qtd. de pizzas
                </label>
                <div className="h-11 p-1 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-1">
                  {[1, 2, 3, 4].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setQtdPizzas(preset)}
                      className={`flex-1 h-full rounded-lg text-sm font-bold tabular-nums transition-all cursor-pointer ${
                        qtdPizzas === preset
                          ? 'bg-slate-900 text-white shadow-2xs'
                          : 'text-slate-600 hover:bg-white hover:text-slate-900'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}

                  <span className="h-5 w-px bg-slate-200 mx-0.5 shrink-0" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={() => setQtdPizzas((q) => Math.max(0, q - 1))}
                    disabled={qtdPizzas === 0}
                    aria-label="Diminuir quantidade de pizzas"
                    className="w-8 h-full rounded-lg hover:bg-white disabled:opacity-35 text-slate-700 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>

                  {(qtdPizzas === 0 || qtdPizzas > 4) && (
                    <span className="min-w-[28px] h-full px-1.5 rounded-lg bg-slate-900 text-white text-sm font-bold tabular-nums flex items-center justify-center shrink-0">
                      {qtdPizzas}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => setQtdPizzas((q) => q + 1)}
                    aria-label="Aumentar quantidade de pizzas"
                    className="w-8 h-full rounded-lg hover:bg-white text-slate-700 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Produtos Especiais (recolhível, 2 colunas com steppers) */}
            <div className="rounded-2xl border border-slate-200/90 bg-slate-50/40 overflow-hidden">
              <button
                type="button"
                onClick={() => setEspeciaisAberto((v) => !v)}
                aria-expanded={especiaisAberto}
                className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-slate-100/60 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {especiaisAberto ? (
                    <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <span className="text-sm font-bold text-slate-900">
                      Produtos especiais
                    </span>
                    {!especiaisAberto && especiaisResumo.length > 0 && (
                      <p className="text-xs text-blue-600 font-medium truncate">
                        {especiaisResumo.join(' · ')}
                      </p>
                    )}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200/70 text-xs font-bold tabular-nums shrink-0">
                  {especiaisEquiv} equiv.
                </span>
              </button>

              {especiaisAberto && (
                <div className="px-3 pb-3 pt-1 grid grid-cols-1 sm:grid-cols-2 gap-2 border-t border-slate-200/70 bg-white">
                  {PRODUTOS_ESPECIAIS_CONFIG.map((cfg) => {
                    const Icon = ESPECIAL_ICONS[cfg.key];
                    const qtd = especiais[cfg.key];
                    return (
                      <div
                        key={cfg.key}
                        className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 transition-colors ${
                          qtd > 0
                            ? 'border-blue-300 bg-blue-50/30'
                            : 'border-slate-200/90 bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200/80 text-slate-500 flex items-center justify-center shrink-0">
                            <Icon className="w-3.5 h-3.5" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 truncate">
                              {cfg.label}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {cfg.regraLabel}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEspecialDelta(cfg.key, -1)}
                            disabled={qtd === 0}
                            aria-label={`Diminuir ${cfg.label}`}
                            className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-6 text-center text-xs font-bold text-slate-900 tabular-nums">
                            {qtd}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleEspecialDelta(cfg.key, 1)}
                            aria-label={`Aumentar ${cfg.label}`}
                            className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </form>

          {/* Footer */}
          <div className="px-5 sm:px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
            <div className="text-xs tabular-nums">
              {missingHint ? (
                <span className="text-amber-600 font-medium">{missingHint}</span>
              ) : !isEditing ? (
                <span className="text-slate-600">
                  <strong className="text-slate-900">{numerosSelecionados.length}</strong>{' '}
                  {numerosSelecionados.length === 1 ? 'comanda' : 'comandas'} ·{' '}
                  <strong className="text-slate-900">{totalPontos}</strong> pts no total
                  {numerosSelecionados.length > 1 && (
                    <span className="text-slate-400"> ({pontosRanking}/comanda)</span>
                  )}
                </span>
              ) : (
                <span className="text-slate-600">
                  <strong className="text-slate-900">{pontosRanking}</strong> pts nesta comanda
                </span>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 flex-wrap">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
                <span>Cancelar</span>
              </button>

              {!isEditing && (
                <button
                  type="button"
                  disabled={!canSubmit}
                  onClick={() => void submitComanda(true)}
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-600 text-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  <span>{savingMode === 'close' ? 'Salvando...' : 'Salvar e fechar'}</span>
                </button>
              )}

              <button
                type="submit"
                form="form-registrar-comanda"
                disabled={!canSubmit}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{savingMode === 'continue' || (isEditing && saving) ? 'Salvando...' : 'Salvar comanda'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </Portal>
  );
}
