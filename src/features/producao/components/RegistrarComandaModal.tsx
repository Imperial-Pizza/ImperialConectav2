'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Heart,
  Lightbulb,
  Minus,
  Package,
  Plus,
  RotateCcw,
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
import { ProducaoApiError } from '../apis/producaoApi';
import type {
  Comanda,
  ComandaFormPayload,
  ComandaItemInput,
  Montador,
  ProdutosEspeciais,
} from '../types';
import {
  calcularEquivalencia,
  EMPTY_ESPECIAIS,
  PRODUTOS_ESPECIAIS_CONFIG,
} from '../utils/equivalencia';
import { parseComandasInput } from '../utils/sequencia';

const LAST_MONTADOR_STORAGE_KEY = 'imperial_producao_ultimo_montador_id';

interface ComandaOverrideState {
  qtdPizzas?: number;
  especiais?: ProdutosEspeciais;
}

interface RegistrarComandaModalProps {
  open: boolean;
  editingComanda: Comanda | null;
  montadores: Montador[];
  onClose: () => void;
  onCreate: (payload: ComandaFormPayload) => Promise<unknown>;
  onUpdate: (
    id: string,
    patch: Partial<
      Pick<Comanda, 'montadorId' | 'montadorNome' | 'qtdPizzas' | 'observacao' | 'especiais'>
    >,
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

function hasAnyEspecial(esp?: ProdutosEspeciais): boolean {
  if (!esp) return false;
  return Object.values(esp).some((v) => v > 0);
}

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
  const [mostrarTodosMontadores, setMostrarTodosMontadores] = useState(false);
  const [numeroInput, setNumeroInput] = useState('');
  const [qtdPizzas, setQtdPizzas] = useState(1);
  const [especiais, setEspeciais] = useState<ProdutosEspeciais>(EMPTY_ESPECIAIS);
  const [overridesPorComanda, setOverridesPorComanda] = useState<
    Record<number, ComandaOverrideState>
  >({});
  const [comandaFocada, setComandaFocada] = useState<number | null>(null);
  const [conflitoMsg, setConflitoMsg] = useState<string | null>(null);
  const [numerosEmConflito, setNumerosEmConflito] = useState<number[]>([]);
  const [especiaisAberto, setEspeciaisAberto] = useState(false);
  const [sessionCount, setSessionCount] = useState(0);
  const [savingMode, setSavingMode] = useState<'continue' | 'close' | null>(null);
  const numeroInputRef = useRef<HTMLInputElement>(null);
  const initSessionKeyRef = useRef<string | null>(null);
  const userTouchedMontadorRef = useRef(false);

  const saving = savingMode !== null;

  useEffect(() => {
    if (!open) {
      initSessionKeyRef.current = null;
      userTouchedMontadorRef.current = false;
      return;
    }

    const currentKey = editingComanda ? `edit:${editingComanda.id}` : 'create';
    if (initSessionKeyRef.current === currentKey) {
      // Se os montadores carregaram depois da abertura e o usuário ainda não mexeu, pré-seleciona sem apagar os inputs
      if (!editingComanda && !userTouchedMontadorRef.current && !montadorId && montadores.length > 0) {
        const presentes = montadores.filter((m) => m.presente !== false);
        let fallbackId = '';
        try {
          const stored = window.localStorage.getItem(LAST_MONTADOR_STORAGE_KEY) ?? '';
          if (stored && presentes.some((m) => m.id === stored)) {
            fallbackId = stored;
          } else if (stored && presentes.length === 0 && montadores.some((m) => m.id === stored)) {
            fallbackId = stored;
          }
        } catch {
          // Ignora indisponibilidade do localStorage
        }
        if (!fallbackId && presentes.length === 1) {
          fallbackId = presentes[0].id;
        }
        if (fallbackId) {
          setMontadorId(fallbackId);
        }
      }
      return;
    }

    initSessionKeyRef.current = currentKey;
    userTouchedMontadorRef.current = false;
    setMontadorBusca('');
    setMostrarTodosMontadores(false);
    setOverridesPorComanda({});
    setComandaFocada(null);
    setConflitoMsg(null);
    setNumerosEmConflito([]);

    if (editingComanda) {
      setMontadorId(editingComanda.montadorId);
      setNumeroInput(String(editingComanda.numero));
      setQtdPizzas(editingComanda.qtdPizzas);
      setEspeciais({ ...editingComanda.especiais });
      setEspeciaisAberto(hasAnyEspecial(editingComanda.especiais));
    } else {
      const presentes = montadores.filter((m) => m.presente !== false);
      let savedMontadorId = '';
      try {
        const stored = window.localStorage.getItem(LAST_MONTADOR_STORAGE_KEY) ?? '';
        if (stored && presentes.some((m) => m.id === stored)) {
          savedMontadorId = stored;
        } else if (stored && presentes.length === 0 && montadores.some((m) => m.id === stored)) {
          savedMontadorId = stored;
        }
      } catch {
        // Ignora indisponibilidade do localStorage
      }
      if (!savedMontadorId && presentes.length === 1) {
        savedMontadorId = presentes[0].id;
      }
      setMontadorId(savedMontadorId);
      setNumeroInput('');
      setQtdPizzas(1);
      setEspeciais({ ...EMPTY_ESPECIAIS });
      setEspeciaisAberto(false);
      setSessionCount(0);
      setTimeout(() => numeroInputRef.current?.focus(), 0);
    }
  }, [open, editingComanda, montadores, montadorId]);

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

  const hasInfoPresenca = useMemo(
    () => montadores.some((m) => typeof m.presente === 'boolean'),
    [montadores],
  );

  const montadoresPresentesCount = useMemo(
    () => (hasInfoPresenca ? montadores.filter((m) => m.presente).length : montadores.length),
    [montadores, hasInfoPresenca],
  );

  const montadoresBase = useMemo(() => {
    if (!hasInfoPresenca || mostrarTodosMontadores || montadoresPresentesCount === 0) {
      return montadores;
    }
    return montadores.filter((m) => m.presente || m.id === montadorId);
  }, [montadores, hasInfoPresenca, mostrarTodosMontadores, montadoresPresentesCount, montadorId]);

  const montadoresFiltrados = useMemo(() => {
    const q = montadorBusca.trim().toLowerCase();
    if (!q) return montadoresBase;
    return montadoresBase.filter((m) => m.nome.toLowerCase().includes(q));
  }, [montadoresBase, montadorBusca]);

  const montadorSelecionado = useMemo(
    () => montadores.find((m) => m.id === montadorId) ?? null,
    [montadores, montadorId],
  );

  const { numeros: numerosSelecionados, inlineQtdMap } = useMemo(
    () => parseComandasInput(numeroInput),
    [numeroInput],
  );

  // Se o número focado foi apagado do campo de texto, limpa o foco individual
  useEffect(() => {
    if (comandaFocada !== null && !numerosSelecionados.includes(comandaFocada)) {
      setComandaFocada(null);
    }
  }, [comandaFocada, numerosSelecionados]);

  // Resolve quantidade e especiais efetivos de cada comanda (padrão + overrides individuais)
  const itensResolvidos = useMemo(() => {
    return numerosSelecionados.map((numero) => {
      const ov = overridesPorComanda[numero];
      const inlineQtd = inlineQtdMap[numero];
      const qtdEfetiva = ov?.qtdPizzas ?? inlineQtd ?? qtdPizzas;
      const especiaisEfetivos = ov?.especiais ?? especiais;
      const isCustom =
        (ov?.qtdPizzas !== undefined && ov.qtdPizzas !== qtdPizzas) ||
        (inlineQtd !== undefined && inlineQtd !== qtdPizzas) ||
        ov?.especiais !== undefined;
      const calc = calcularEquivalencia(qtdEfetiva, especiaisEfetivos);

      return {
        numero,
        qtdPizzas: qtdEfetiva,
        especiais: especiaisEfetivos,
        isCustom,
        ...calc,
      };
    });
  }, [numerosSelecionados, overridesPorComanda, inlineQtdMap, qtdPizzas, especiais]);

  const customCount = useMemo(
    () => itensResolvidos.filter((it) => it.isCustom).length,
    [itensResolvidos],
  );

  // Produtos especiais exibidos no painel (edita o padrão ou a comanda focada se estiver selecionada)
  const editandoEspeciaisDaFocada =
    !isEditing && comandaFocada !== null && numerosSelecionados.length > 1;
  const especiaisAtivosNoPainel = editandoEspeciaisDaFocada
    ? (overridesPorComanda[comandaFocada]?.especiais ?? especiais)
    : especiais;

  const { especiaisEquiv, pontosRanking } = useMemo(
    () => calcularEquivalencia(qtdPizzas, especiais),
    [qtdPizzas, especiais],
  );

  const { especiaisEquiv: especiaisEquivPainel } = useMemo(
    () => calcularEquivalencia(0, especiaisAtivosNoPainel),
    [especiaisAtivosNoPainel],
  );

  const especiaisResumo = useMemo(() => {
    return PRODUTOS_ESPECIAIS_CONFIG.filter((cfg) => especiaisAtivosNoPainel[cfg.key] > 0).map(
      (cfg) => `${cfg.label} ×${especiaisAtivosNoPainel[cfg.key]}`,
    );
  }, [especiaisAtivosNoPainel]);

  const totalPontos = useMemo(() => {
    const soma = itensResolvidos.reduce((acc, it) => acc + it.pontosRanking, 0);
    return Math.round(soma * 100) / 100;
  }, [itensResolvidos]);

  if (!open) return null;

  const showMontadorSearch = montadoresBase.length > 6 || montadorBusca.trim().length > 0;
  const numeroInvalido =
    !isEditing && numeroInput.trim().length > 0 && numerosSelecionados.length === 0;
  const canSubmit =
    Boolean(montadorSelecionado) && (isEditing || numerosSelecionados.length > 0) && !saving;

  const missingHint = !montadorSelecionado
    ? 'Selecione o montador'
    : !isEditing && numerosSelecionados.length === 0
      ? 'Informe o nº da comanda'
      : null;

  const itemFocado =
    comandaFocada !== null
      ? (itensResolvidos.find((it) => it.numero === comandaFocada) ?? null)
      : null;

  const handleSelectMontador = (id: string) => {
    userTouchedMontadorRef.current = true;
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

  const setQtdComandaIndividual = (numero: number, novaQtd: number) => {
    const clamped = Math.max(0, novaQtd);
    setOverridesPorComanda((prev) => ({
      ...prev,
      [numero]: {
        ...prev[numero],
        qtdPizzas: clamped,
      },
    }));
  };

  const resetComandaIndividual = (numero: number) => {
    setOverridesPorComanda((prev) => {
      const next = { ...prev };
      delete next[numero];
      return next;
    });
  };

  const handleEspecialDelta = (key: keyof ProdutosEspeciais, delta: number) => {
    if (editandoEspeciaisDaFocada && comandaFocada !== null) {
      setOverridesPorComanda((prev) => {
        const baseEsp = prev[comandaFocada]?.especiais ?? { ...especiais };
        return {
          ...prev,
          [comandaFocada]: {
            ...prev[comandaFocada],
            especiais: {
              ...baseEsp,
              [key]: Math.max(0, (baseEsp[key] ?? 0) + delta),
            },
          },
        };
      });
      return;
    }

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

    const itensPayload: ComandaItemInput[] = itensResolvidos.map((it) => ({
      numero: it.numero,
      qtdPizzas: it.qtdPizzas,
      especiais: it.especiais,
    }));

    setSavingMode(closeAfter ? 'close' : 'continue');
    try {
      await onCreate({
        numeros: numerosSelecionados,
        itens: itensPayload,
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
      setOverridesPorComanda({});
      setComandaFocada(null);
      setConflitoMsg(null);
      setNumerosEmConflito([]);
      setEspeciaisAberto(false);
      setTimeout(() => numeroInputRef.current?.focus(), 0);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Não foi possível registrar a comanda.';
      const isConflict =
        (err instanceof ProducaoApiError && err.status === 409) ||
        msg.toLowerCase().includes('já foi registrada') ||
        msg.toLowerCase().includes('já foram registradas') ||
        msg.toLowerCase().includes('já está registrada');

      if (isConflict) {
        const matches = Array.from(msg.matchAll(/#(\d+)/g)).map((m) =>
          Number.parseInt(m[1], 10),
        );
        setConflitoMsg(msg);
        setNumerosEmConflito(matches);
        toast(msg, {
          icon: '⚠️',
          duration: 5500,
          style: {
            background: '#FFFBEB',
            color: '#78350F',
            border: '1px solid #FCD34D',
          },
        });
      } else {
        toast.error(msg);
      }
    } finally {
      setSavingMode(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitComanda(isEditing);
  };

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
                  {hasInfoPresenca ? (
                    <span className="ml-1.5 font-semibold text-emerald-600">
                      ({montadoresPresentesCount} em turno)
                    </span>
                  ) : montadores.length > 6 ? (
                    <span className="ml-1.5 font-semibold text-slate-400">
                      ({montadores.length})
                    </span>
                  ) : null}
                </label>
                <div className="flex items-center gap-2">
                  {hasInfoPresenca && montadores.length > montadoresPresentesCount && (
                    <button
                      type="button"
                      onClick={() => setMostrarTodosMontadores((v) => !v)}
                      className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 underline cursor-pointer"
                    >
                      {mostrarTodosMontadores
                        ? `Só presentes (${montadoresPresentesCount})`
                        : `Ver todos (${montadores.length})`}
                    </button>
                  )}
                  {montadorSelecionado && (
                    <span className="text-xs font-semibold text-blue-600 truncate max-w-[180px]">
                      {montadorSelecionado.nome}
                    </span>
                  )}
                </div>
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
                        {selected ? (
                          <Check className="w-3.5 h-3.5 shrink-0" />
                        ) : m.presente ? (
                          <span
                            className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
                            title="Com ponto ativo"
                          />
                        ) : null}
                        <span className="truncate max-w-[160px]">{m.nome}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Nº da Comanda + Qtd. Pizzas (Padrão) */}
            <div className="space-y-2.5">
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
                      onChange={(e) => {
                        setNumeroInput(e.target.value);
                        if (conflitoMsg) {
                          setConflitoMsg(null);
                          setNumerosEmConflito([]);
                        }
                      }}
                      placeholder="Ex.: 1, 2, 3, 4 ou 3=4"
                      className={`w-full h-11 pl-8 pr-3.5 rounded-xl border text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 disabled:opacity-60 ${
                        numeroInvalido
                          ? 'bg-red-50/50 border-red-300 focus:ring-red-500/25 focus:border-red-500'
                          : 'bg-slate-50 border-slate-200 focus:ring-blue-500/30 focus:border-blue-500'
                      }`}
                    />
                  </div>
                  {numeroInvalido && (
                    <p className="text-[11px] font-medium text-red-600">
                      Informe números válidos (ex.: 1, 2, 3 ou 3=4).
                    </p>
                  )}
                  {conflitoMsg && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <p className="text-[11px] font-semibold text-amber-900 leading-snug">
                          {conflitoMsg}
                        </p>
                      </div>
                      {numerosEmConflito.length > 0 && numerosSelecionados.length > numerosEmConflito.length && (
                        <button
                          type="button"
                          onClick={() => {
                            const restantes = itensResolvidos
                              .filter((it) => !numerosEmConflito.includes(it.numero))
                              .map((it) =>
                                it.qtdPizzas !== qtdPizzas
                                  ? `${it.numero}=${it.qtdPizzas}`
                                  : String(it.numero),
                              );
                            setNumeroInput(restantes.join(', '));
                            setConflitoMsg(null);
                            setNumerosEmConflito([]);
                          }}
                          className="text-[11px] font-bold text-amber-800 hover:text-amber-950 underline whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Remover repetidas
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {numerosSelecionados.length > 1 ? 'Qtd. de pizzas (padrão)' : 'Qtd. de pizzas'}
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

              {/* Chips interativos das comandas (clique para personalizar uma comanda específica, ex.: #3 com 4 pizzas) */}
              {!isEditing && itensResolvidos.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex flex-wrap gap-1.5">
                      {itensResolvidos.map((it) => {
                        const isFocused = comandaFocada === it.numero;
                        const interactive = itensResolvidos.length > 1;
                        const showPizzaBadge = it.isCustom || customCount > 0 || isFocused;

                        if (!interactive) {
                          return (
                            <span
                              key={it.numero}
                              className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200/80 text-xs font-bold tabular-nums"
                            >
                              #{it.numero}
                            </span>
                          );
                        }

                        return (
                          <button
                            key={it.numero}
                            type="button"
                            aria-pressed={isFocused}
                            onClick={() =>
                              setComandaFocada((atual) => (atual === it.numero ? null : it.numero))
                            }
                            title={`Clique para ajustar a quantidade individual da comanda #${it.numero}`}
                            className={`h-7 px-2.5 rounded-lg border text-xs font-bold tabular-nums inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                              numerosEmConflito.includes(it.numero)
                                ? 'bg-red-50 text-red-700 border-red-300 ring-1 ring-red-400/40'
                                : isFocused
                                  ? 'bg-blue-600 text-white border-blue-600 ring-2 ring-blue-500/25 shadow-2xs'
                                  : it.isCustom
                                    ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100/70'
                                    : 'bg-blue-50/70 text-blue-700 border-blue-200/80 hover:bg-blue-100/70'
                            }`}
                          >
                            <span>#{it.numero}</span>
                            {showPizzaBadge && (
                              <span
                                className={`px-1.5 py-0.2 rounded text-[10px] font-extrabold ${
                                  isFocused
                                    ? 'bg-white/20 text-white'
                                    : it.isCustom
                                      ? 'bg-amber-200/80 text-amber-950'
                                      : 'bg-blue-100 text-blue-800'
                                }`}
                              >
                                {it.qtdPizzas}p
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {itensResolvidos.length > 1 && comandaFocada === null && (
                      <span className="text-[11px] text-slate-400">
                        Toque em um chip (ex.: #{itensResolvidos[0]?.numero}) para qtd. diferente
                      </span>
                    )}
                  </div>

                  {/* Barra inline de ajuste individual da comanda clicada */}
                  {itemFocado && itensResolvidos.length > 1 && (
                    <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-2.5 sm:px-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-slate-900">
                          Comanda #{itemFocado.numero}:
                        </span>
                        <span className="text-xs text-slate-600">
                          {itemFocado.qtdPizzas}{' '}
                          {itemFocado.qtdPizzas === 1 ? 'pizza' : 'pizzas'}
                        </span>
                        {itemFocado.isCustom && (
                          <button
                            type="button"
                            onClick={() => resetComandaIndividual(itemFocado.numero)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 underline cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Usar padrão ({qtdPizzas})</span>
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <div className="h-9 p-1 rounded-lg border border-blue-200 bg-white flex items-center gap-1">
                          {[1, 2, 3, 4].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setQtdComandaIndividual(itemFocado.numero, preset)}
                              className={`w-7 h-full rounded-md text-xs font-bold tabular-nums transition-all cursor-pointer ${
                                itemFocado.qtdPizzas === preset
                                  ? 'bg-blue-600 text-white shadow-2xs'
                                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                              }`}
                            >
                              {preset}
                            </button>
                          ))}

                          <span className="h-4 w-px bg-slate-200 mx-0.5" aria-hidden="true" />

                          <button
                            type="button"
                            onClick={() =>
                              setQtdComandaIndividual(itemFocado.numero, itemFocado.qtdPizzas - 1)
                            }
                            disabled={itemFocado.qtdPizzas === 0}
                            aria-label={`Diminuir pizzas da comanda #${itemFocado.numero}`}
                            className="w-7 h-full rounded-md hover:bg-slate-100 disabled:opacity-35 text-slate-700 flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>

                          {(itemFocado.qtdPizzas === 0 || itemFocado.qtdPizzas > 4) && (
                            <span className="min-w-[24px] h-full px-1 rounded-md bg-blue-600 text-white text-xs font-bold tabular-nums flex items-center justify-center">
                              {itemFocado.qtdPizzas}
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              setQtdComandaIndividual(itemFocado.numero, itemFocado.qtdPizzas + 1)
                            }
                            aria-label={`Aumentar pizzas da comanda #${itemFocado.numero}`}
                            className="w-7 h-full rounded-md hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => setComandaFocada(null)}
                          aria-label="Concluir ajuste individual"
                          title="Fechar ajuste individual"
                          className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white/80 flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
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
                      {editandoEspeciaisDaFocada
                        ? `Produtos especiais (só comanda #${comandaFocada})`
                        : 'Produtos especiais'}
                    </span>
                    {!especiaisAberto && especiaisResumo.length > 0 && (
                      <p className="text-xs text-blue-600 font-medium truncate">
                        {especiaisResumo.join(' · ')}
                      </p>
                    )}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200/70 text-xs font-bold tabular-nums shrink-0">
                  {editandoEspeciaisDaFocada ? especiaisEquivPainel : especiaisEquiv} equiv.
                </span>
              </button>

              {especiaisAberto && (
                <div className="px-3 pb-3 pt-1 grid grid-cols-1 sm:grid-cols-2 gap-2 border-t border-slate-200/70 bg-white">
                  {PRODUTOS_ESPECIAIS_CONFIG.map((cfg) => {
                    const Icon = ESPECIAL_ICONS[cfg.key];
                    const qtd = especiaisAtivosNoPainel[cfg.key];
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
            <div className="text-xs tabular-nums min-w-0">
              {missingHint ? (
                <span className="text-amber-600 font-medium">{missingHint}</span>
              ) : !isEditing ? (
                <span className="text-slate-600">
                  <strong className="text-slate-900">{numerosSelecionados.length}</strong>{' '}
                  {numerosSelecionados.length === 1 ? 'comanda' : 'comandas'} ·{' '}
                  <strong className="text-slate-900">{totalPontos}</strong> pts no total
                  {numerosSelecionados.length > 1 && (
                    <span className="text-slate-400">
                      {customCount > 0
                        ? ` (${customCount} personalizada${customCount > 1 ? 's' : ''})`
                        : ` (${pontosRanking}/comanda)`}
                    </span>
                  )}
                </span>
              ) : (
                <span className="text-slate-600">
                  <strong className="text-slate-900">{pontosRanking}</strong> pts nesta comanda
                </span>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer"
              >
                <XCircle className="w-4 h-4 shrink-0" />
                <span>Cancelar</span>
              </button>

              {!isEditing && (
                <button
                  type="button"
                  disabled={!canSubmit}
                  onClick={() => void submitComanda(true)}
                  className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-600 text-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer"
                >
                  <span>{savingMode === 'close' ? 'Salvando...' : 'Salvar e fechar'}</span>
                </button>
              )}

              <button
                type="submit"
                form="form-registrar-comanda"
                disabled={!canSubmit}
                className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold whitespace-nowrap shadow-sm transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4 shrink-0" />
                <span>
                  {savingMode === 'continue' || (isEditing && saving)
                    ? 'Salvando...'
                    : 'Salvar comanda'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </Portal>
  );
}
