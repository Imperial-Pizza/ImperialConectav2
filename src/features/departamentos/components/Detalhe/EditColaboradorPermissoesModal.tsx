'use client';

import { useState, useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Boxes,
  Briefcase,
  Building2,
  Calendar,
  CalendarDays,
  Check,
  CreditCard,
  DollarSign,
  Landmark,
  Loader2,
  Mail,
  Pencil,
  Phone,
  QrCode,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  User,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { Portal } from '@/components/ui/Portal';
import {
  SYSTEM_MODULES_MANIFEST,
  buildDefaultPermissoesForRole,
  getSubpaginasByModuloSlug,
} from '../../modules.manifest';
import {
  updateCpfColaborador,
  updatePermissoesColaborador,
  updateRemuneracaoColaborador,
} from '../../services/departamentosService';
import { PermissoesChecklistEditor } from './PermissoesChecklistEditor';
import type {
  DepartamentoColaborador,
  DepartamentoDetalhe,
  ModalidadeRemuneracao,
  ModuloPaginaItem,
  ModuloSistema,
  PermissoesPorPaginaMap,
} from '../../types';

function formatBrlCurrencyInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (!digits) return '';
  const cents = Number(digits);
  if (!Number.isFinite(cents) || cents === 0) return '';
  return (cents / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function parseBrlCurrencyToNumber(formatted: string): number {
  const digits = formatted.replace(/\D/g, '');
  if (!digits) return 0;
  const num = Number(digits) / 100;
  return Number.isFinite(num) ? num : 0;
}

function formatCpfInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  }
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
}

function isValidCpf(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) {
    return false;
  }

  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(digits[i]) * (10 - i);
  }
  let check1 = (sum * 10) % 11;
  if (check1 === 10) check1 = 0;
  if (check1 !== Number(digits[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += Number(digits[i]) * (11 - i);
  }
  let check2 = (sum * 10) % 11;
  if (check2 === 10) check2 = 0;
  return check2 === Number(digits[10]);
}

interface EditColaboradorPermissoesModalProps {
  open: boolean;
  colaborador: DepartamentoColaborador | null;
  departamento: DepartamentoDetalhe;
  catalogoModulos?: ModuloSistema[];
  canEditPermissoes?: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

type DetailTab = 'dados' | 'permissoes';

export function EditColaboradorPermissoesModal({
  open,
  colaborador,
  departamento,
  catalogoModulos = [],
  canEditPermissoes = true,
  onClose,
  onSuccess,
}: EditColaboradorPermissoesModalProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>('dados');
  const [permissoes, setPermissoes] = useState<PermissoesPorPaginaMap>({});
  const [isSaving, setIsSaving] = useState(false);

  const [isEditingRemun, setIsEditingRemun] = useState(false);
  const [editModalidade, setEditModalidade] =
    useState<ModalidadeRemuneracao>('fixo');
  const [editValorRemun, setEditValorRemun] = useState('');
  const [isSavingRemun, setIsSavingRemun] = useState(false);

  const [isEditingCpf, setIsEditingCpf] = useState(false);
  const [editCpf, setEditCpf] = useState('');
  const [isSavingCpf, setIsSavingCpf] = useState(false);

  const modulosDoDepartamento = useMemo<
    (ModuloSistema & { subpaginas: ModuloPaginaItem[] })[]
  >(() => {
    const baseCatalogo: ModuloSistema[] =
      catalogoModulos.length > 0
        ? catalogoModulos
        : SYSTEM_MODULES_MANIFEST.map((m, idx) => ({
            id: m.slug,
            slug: m.slug,
            nome: m.nome,
            descricao: m.descricao,
            rota: m.rota,
            icone: m.icone,
            status: m.status,
            ordem: m.ordem ?? idx + 1,
          }));

    const cod = (departamento.codigo || '').toUpperCase();
    const depSlugsFromObj = (departamento.modulos || []).map((m) =>
      m.slug.toLowerCase()
    );

    const allowedSlugs =
      depSlugsFromObj.length > 0
        ? depSlugsFromObj
        : SYSTEM_MODULES_MANIFEST.filter((m) =>
            (m.departamentosCodigos || []).includes(cod)
          ).map((m) => m.slug.toLowerCase());

    const filtered =
      allowedSlugs.length > 0
        ? baseCatalogo.filter((m) =>
            allowedSlugs.includes(m.slug.toLowerCase())
          )
        : baseCatalogo;

    return filtered.map((mod) => ({
      ...mod,
      subpaginas: getSubpaginasByModuloSlug(mod.slug),
    }));
  }, [catalogoModulos, departamento.modulos, departamento.codigo]);

  const todasPaginasDoDepartamento = useMemo<ModuloPaginaItem[]>(() => {
    return modulosDoDepartamento.flatMap((m) => m.subpaginas);
  }, [modulosDoDepartamento]);

  useEffect(() => {
    if (open && colaborador) {
      setActiveTab('dados');
      setIsEditingRemun(false);
      setIsEditingCpf(false);
      setEditCpf(
        formatCpfInput(
          colaborador.cpf || colaborador.dadosBancarios?.titular_cpf || ''
        )
      );
      const initialIsDiarista =
        colaborador.remuneracao?.modalidade === 'diarista' ||
        colaborador.tipoContratacao === 'diarista';
      setEditModalidade(initialIsDiarista ? 'diarista' : 'fixo');
      const valInicial = Number(colaborador.remuneracao?.valor ?? 0);
      setEditValorRemun(
        valInicial > 0
          ? valInicial.toLocaleString('pt-BR', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })
          : ''
      );
      const initialRole = colaborador.role || 'operador';

      if (
        colaborador.permissoes &&
        Object.keys(colaborador.permissoes).length > 0
      ) {
        setPermissoes(colaborador.permissoes);
      } else {
        setPermissoes(
          buildDefaultPermissoesForRole(
            initialRole,
            todasPaginasDoDepartamento,
            departamento.codigo
          )
        );
      }
    }
  }, [open, colaborador, todasPaginasDoDepartamento, departamento.codigo]);

  if (!colaborador) return null;

  const handleRestoreDefaults = () => {
    setPermissoes(
      buildDefaultPermissoesForRole(
        colaborador.role || 'operador',
        todasPaginasDoDepartamento,
        departamento.codigo
      )
    );
  };

  const handleSave = async () => {
    const hasAtLeastOneView = todasPaginasDoDepartamento.some(
      (p) => permissoes[p.slug]?.view
    );
    if (!hasAtLeastOneView) {
      toast.error(
        'Selecione pelo menos 1 página com permissão de Visualizar para o colaborador.'
      );
      return;
    }

    setIsSaving(true);
    try {
      await updatePermissoesColaborador(
        colaborador.id,
        permissoes,
        colaborador.role
      );
      toast.success(
        `Permissões de "${colaborador.nome}" atualizadas com sucesso!`
      );
      onClose();
      onSuccess();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar as permissões do colaborador.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const totalPaginasLiberadas = todasPaginasDoDepartamento.filter(
    (p) => permissoes[p.slug]?.view
  ).length;

  const bank = colaborador.dadosBancarios;
  const remun = colaborador.remuneracao;
  const isDiarista =
    remun?.modalidade === 'diarista' ||
    colaborador.tipoContratacao === 'diarista';

  const handleSaveRemuneracao = async () => {
    setIsSavingRemun(true);
    try {
      const valorNumerico = parseBrlCurrencyToNumber(editValorRemun);
      await updateRemuneracaoColaborador(
        colaborador.id,
        editModalidade,
        valorNumerico
      );
      toast.success('Vínculo e remuneração atualizados com sucesso!');
      setIsEditingRemun(false);
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar a remuneração.'
      );
    } finally {
      setIsSavingRemun(false);
    }
  };

  const rawColaboradorCpf =
    colaborador.cpf || colaborador.dadosBancarios?.titular_cpf || '';
  const formattedColaboradorCpf = rawColaboradorCpf
    ? formatCpfInput(rawColaboradorCpf)
    : '';

  const handleSaveCpf = async () => {
    const cleanCpfDigits = editCpf.replace(/\D/g, '');
    if (!cleanCpfDigits) {
      toast.error('O CPF do colaborador é obrigatório.');
      return;
    }
    if (cleanCpfDigits.length !== 11 || !isValidCpf(cleanCpfDigits)) {
      toast.error('Informe um CPF válido (11 dígitos).');
      return;
    }

    setIsSavingCpf(true);
    try {
      await updateCpfColaborador(colaborador.id, cleanCpfDigits);
      toast.success('CPF do colaborador atualizado com sucesso!');
      setIsEditingCpf(false);
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar o CPF do colaborador.'
      );
    } finally {
      setIsSavingCpf(false);
    }
  };

  return (
    <Portal>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => !isSaving && onClose()}
              className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            />

            {/* Modal Dialog */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-100 flex flex-col max-h-[90vh] overflow-hidden z-10"
            >
              {/* Header com Identificação do Colaborador + Abas */}
              <div className="px-6 pt-5 pb-4 border-b border-slate-100 space-y-4 bg-white">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-red-600 text-white font-black text-sm flex items-center justify-center shrink-0 shadow-sm shadow-red-600/20">
                      {colaborador.avatar ||
                        colaborador.nome.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-base font-black text-slate-900 tracking-tight leading-tight truncate">
                          {colaborador.nome}
                        </h2>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            colaborador.active
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {colaborador.active ? 'Ativo' : 'Inativo'}
                        </span>
                        {!colaborador.hasUser && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-50 text-amber-700 border border-amber-200">
                            Sem Login
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 font-semibold mt-0.5 truncate">
                        {colaborador.cargo || 'Colaborador'} •{' '}
                        {departamento.nome} ({departamento.codigo})
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isSaving}
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Abas de Detalhes: Dados & Conta vs Telas & Permissões */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('dados')}
                    className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl text-xs font-black border transition-all cursor-pointer ${
                      activeTab === 'dados'
                        ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200/80'
                    }`}
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>Dados do Colaborador</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('permissoes')}
                    className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl text-xs font-black border transition-all cursor-pointer ${
                      activeTab === 'permissoes'
                        ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200/80'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Telas & Permissões</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono ${
                        activeTab === 'permissoes'
                          ? 'bg-white/20 text-white'
                          : 'bg-white text-slate-700 border border-slate-200'
                      }`}
                    >
                      {totalPaginasLiberadas}/{todasPaginasDoDepartamento.length}
                    </span>
                  </button>
                </div>
              </div>

              {/* Corpo do Modal */}
              <div className="flex-1 overflow-y-auto p-6">
                <AnimatePresence mode="wait">
                  {activeTab === 'dados' ? (
                    <motion.div
                      key="tab-dados"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.15 }}
                      className="space-y-4"
                    >
                      {/* Informações Pessoais e Contato */}
                      <div className="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4 space-y-3">
                        <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-red-600" />
                          <span>Informações & Contato</span>
                        </h3>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="p-3 rounded-xl bg-white border border-slate-200/80 sm:col-span-2">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                                <CreditCard className="w-3 h-3" />
                                CPF do Colaborador *
                              </p>
                              {canEditPermissoes && !isEditingCpf && (
                                <button
                                  type="button"
                                  onClick={() => setIsEditingCpf(true)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-bold transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-2.5 h-2.5" />
                                  <span>
                                    {formattedColaboradorCpf
                                      ? 'Editar'
                                      : 'Informar CPF'}
                                  </span>
                                </button>
                              )}
                            </div>

                            {isEditingCpf ? (
                              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mt-2">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={14}
                                  required
                                  value={editCpf}
                                  onChange={(e) =>
                                    setEditCpf(formatCpfInput(e.target.value))
                                  }
                                  placeholder="000.000.000-00"
                                  className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-mono font-bold focus:outline-none focus:border-slate-900 bg-slate-50/60 focus:bg-white text-slate-900"
                                  autoFocus
                                />
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isSavingCpf}
                                    onClick={() => {
                                      setIsEditingCpf(false);
                                      setEditCpf(formattedColaboradorCpf);
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                                  >
                                    Cancelar
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isSavingCpf}
                                    onClick={handleSaveCpf}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-[11px] font-black cursor-pointer"
                                  >
                                    {isSavingCpf ? (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                      <Check className="w-3 h-3" />
                                    )}
                                    <span>Salvar CPF</span>
                                  </button>
                                </div>
                              </div>
                            ) : formattedColaboradorCpf ? (
                              <p className="text-xs font-mono font-black text-slate-900 mt-1">
                                {formattedColaboradorCpf}
                              </p>
                            ) : (
                              <p className="text-xs font-semibold text-amber-600 mt-1">
                                Pendente de preenchimento
                              </p>
                            )}
                          </div>

                          <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                            <p className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                              <Briefcase className="w-3 h-3" />
                              Cargo / Função
                            </p>
                            <p className="text-xs font-black text-slate-900 mt-1">
                              {colaborador.cargo || 'Colaborador'}
                            </p>
                          </div>

                          <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                            <p className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                              <Building2 className="w-3 h-3" />
                              Departamento
                            </p>
                            <p className="text-xs font-black text-slate-900 mt-1">
                              {departamento.nome} ({departamento.codigo})
                            </p>
                          </div>

                          <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                            <p className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                              <Mail className="w-3 h-3" />
                              E-mail Corporativo
                            </p>
                            {colaborador.email ? (
                              <a
                                href={`mailto:${colaborador.email}`}
                                className="text-xs font-bold text-blue-600 hover:underline mt-1 block truncate"
                              >
                                {colaborador.email}
                              </a>
                            ) : (
                              <p className="text-xs text-slate-400 mt-1">
                                Não informado
                              </p>
                            )}
                          </div>

                          <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                            <p className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                              <Phone className="w-3 h-3" />
                              Telefone / WhatsApp
                            </p>
                            <p className="text-xs font-mono font-bold text-slate-900 mt-1">
                              {colaborador.telefone || 'Não informado'}
                            </p>
                          </div>

                          <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                            <p className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                              <ShieldCheck className="w-3 h-3" />
                              Nível de Conta
                            </p>
                            <p className="text-xs font-black text-slate-900 uppercase mt-1">
                              {colaborador.hasUser
                                ? colaborador.role || 'Operador'
                                : 'Sem acesso ao sistema'}
                            </p>
                          </div>

                          <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                            <p className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              Cadastrado em
                            </p>
                            <p className="text-xs font-mono font-bold text-slate-900 mt-1">
                              {colaborador.createdAt
                                ? new Date(
                                    colaborador.createdAt
                                  ).toLocaleDateString('pt-BR')
                                : '—'}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Vínculo & Remuneração */}
                      <div className="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                            <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Vínculo &amp; Remuneração</span>
                          </h3>

                          {canEditPermissoes && !isEditingRemun && (
                            <button
                              type="button"
                              onClick={() => setIsEditingRemun(true)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Editar</span>
                            </button>
                          )}
                        </div>

                        {isEditingRemun ? (
                          <div className="space-y-3 bg-white p-3.5 rounded-xl border border-slate-200/90">
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                              <div className="sm:col-span-6">
                                <span className="block text-[11px] font-bold text-slate-600 mb-1">
                                  Tipo de Vínculo
                                </span>
                                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-50 border border-slate-200/80">
                                  <button
                                    type="button"
                                    onClick={() => setEditModalidade('fixo')}
                                    className={`flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                                      editModalidade === 'fixo'
                                        ? 'bg-slate-900 text-white shadow-2xs'
                                        : 'text-slate-600 hover:bg-slate-100'
                                    }`}
                                  >
                                    <Briefcase className="w-3.5 h-3.5" />
                                    <span>Fixo</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => setEditModalidade('diarista')}
                                    className={`flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                                      editModalidade === 'diarista'
                                        ? 'bg-amber-500 text-white shadow-2xs'
                                        : 'text-slate-600 hover:bg-slate-100'
                                    }`}
                                  >
                                    <CalendarDays className="w-3.5 h-3.5" />
                                    <span>Diarista</span>
                                  </button>
                                </div>
                              </div>

                              <div className="sm:col-span-6">
                                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                  {editModalidade === 'fixo'
                                    ? 'Valor do Salário (R$)'
                                    : 'Valor da Diária (R$)'}
                                </label>
                                <div className="relative">
                                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-xs font-black text-slate-400">
                                    R$
                                  </span>
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    value={editValorRemun}
                                    onChange={(e) =>
                                      setEditValorRemun(
                                        formatBrlCurrencyInput(e.target.value)
                                      )
                                    }
                                    placeholder={
                                      editModalidade === 'fixo'
                                        ? '2.500,00'
                                        : '250,00'
                                    }
                                    className="w-full pl-9 pr-14 py-2 rounded-xl border border-slate-200 text-xs font-mono font-black focus:outline-none focus:border-slate-900 bg-slate-50/60 focus:bg-white text-slate-900"
                                  />
                                  <span className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-[10px] font-bold text-slate-400">
                                    {editModalidade === 'fixo' ? '/mês' : '/dia'}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-1">
                              <button
                                type="button"
                                disabled={isSavingRemun}
                                onClick={() => setIsEditingRemun(false)}
                                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                disabled={isSavingRemun}
                                onClick={handleSaveRemuneracao}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-black cursor-pointer"
                              >
                                {isSavingRemun ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Check className="w-3.5 h-3.5" />
                                )}
                                <span>Salvar Vínculo</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                              <p className="text-[10px] font-bold uppercase text-slate-400">
                                Modalidade de Vínculo
                              </p>
                              <p className="text-xs font-black text-slate-900 mt-1">
                                {isDiarista
                                  ? 'Diarista (Por Diária)'
                                  : 'Fixo (Mensalista)'}
                              </p>
                            </div>

                            <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                              <p className="text-[10px] font-bold uppercase text-slate-400">
                                {isDiarista
                                  ? 'Valor da Diária'
                                  : 'Valor do Salário Mensal'}
                              </p>
                              <p className="text-xs font-mono font-black text-emerald-700 mt-1">
                                {remun && remun.valor > 0
                                  ? `${remun.valor.toLocaleString('pt-BR', {
                                      style: 'currency',
                                      currency: 'BRL',
                                    })} ${isDiarista ? '/ dia' : '/ mês'}`
                                  : 'Não informado'}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Dados Bancários e PIX */}
                      <div className="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4 space-y-3">
                        <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                          <Landmark className="w-3.5 h-3.5 text-blue-600" />
                          <span>Dados Bancários & PIX</span>
                        </h3>

                        {bank && (bank.banco_nome || bank.chave_pix || bank.conta) ? (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                              <p className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                                <Landmark className="w-3 h-3" />
                                Instituição
                              </p>
                              <p className="text-xs font-black text-slate-900 mt-1">
                                {bank.banco_codigo
                                  ? `${bank.banco_codigo} — ${bank.banco_nome}`
                                  : bank.banco_nome || '—'}
                              </p>
                            </div>

                            <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                              <p className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                                <CreditCard className="w-3 h-3" />
                                Agência / Conta ({bank.tipo_conta || 'corrente'})
                              </p>
                              <p className="text-xs font-mono font-bold text-slate-900 mt-1">
                                Ag: {bank.agencia || '—'} • CC:{' '}
                                {bank.conta || '—'}
                                {bank.digito_conta
                                  ? `-${bank.digito_conta}`
                                  : ''}
                              </p>
                            </div>

                            <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                              <p className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                                <QrCode className="w-3 h-3 text-emerald-600" />
                                Chave PIX ({bank.tipo_chave_pix || 'principal'})
                              </p>
                              <p className="text-xs font-mono font-bold text-emerald-700 mt-1 truncate">
                                {bank.chave_pix || 'Não cadastrada'}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="p-4 rounded-xl bg-white border border-dashed border-slate-200 text-center">
                            <p className="text-xs font-semibold text-slate-400">
                              Nenhum dado bancário ou chave PIX cadastrado para este colaborador.
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Resumo Rápido de Módulos Liberados */}
                      <div className="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4 flex items-center justify-between gap-3 flex-wrap">
                        <div className="flex items-center gap-2.5">
                          <Boxes className="w-4 h-4 text-red-600 shrink-0" />
                          <div>
                            <p className="text-xs font-black text-slate-900">
                              {totalPaginasLiberadas} de{' '}
                              {todasPaginasDoDepartamento.length} páginas do
                              setor liberadas
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Consulte ou edite as permissões detalhadas na aba ao lado
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setActiveTab('permissoes')}
                          className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-bold transition-colors cursor-pointer"
                        >
                          Ver Telas & Permissões →
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="tab-permissoes"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.15 }}
                    >
                      <PermissoesChecklistEditor
                        departamentoNome={departamento.nome}
                        departamentoCodigo={departamento.codigo}
                        modulosDoDepartamento={modulosDoDepartamento}
                        permissoes={permissoes}
                        onChange={canEditPermissoes ? setPermissoes : () => {}}
                        onRestoreDefaults={handleRestoreDefaults}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Footer */}
              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/60 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSaving}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Fechar
                </button>

                {activeTab === 'permissoes' && canEditPermissoes && (
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={isSaving}
                    className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white text-xs font-black transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Salvando Permissões...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>Salvar Permissões</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}
