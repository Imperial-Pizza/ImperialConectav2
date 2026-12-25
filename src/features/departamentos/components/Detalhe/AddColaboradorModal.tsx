'use client';

import { useState, useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  CalendarDays,
  Check,
  CreditCard,
  DollarSign,
  Eye,
  EyeOff,
  Hash,
  KeyRound,
  Landmark,
  Loader2,
  Lock,
  Mail,
  Phone,
  QrCode,
  User,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { Portal } from '@/components/ui/Portal';
import { CustomSelect } from '@/components/ui/CustomSelect';
import {
  SYSTEM_MODULES_MANIFEST,
  buildDefaultPermissoesForRole,
  getSubpaginasByModuloSlug,
} from '../../modules.manifest';
import { criarColaboradorNoDepartamento } from '../../services/departamentosService';
import { PermissoesChecklistEditor } from './PermissoesChecklistEditor';
import type {
  DepartamentoDetalhe,
  ModalidadeRemuneracao,
  ModuloPaginaItem,
  ModuloSistema,
  PermissoesPorPaginaMap,
} from '../../types';

interface AddColaboradorModalProps {
  open: boolean;
  departamento: DepartamentoDetalhe;
  catalogoModulos?: ModuloSistema[];
  onClose: () => void;
  onSuccess: () => void;
}

type WizardStep = 1 | 2 | 3;

const inputClass =
  'w-full px-4 py-3 rounded-2xl border border-slate-200 text-xs focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/10 bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 font-semibold transition-all';

const STEPS: { id: WizardStep; title: string; subtitle: string }[] = [
  {
    id: 1,
    title: 'Dados Pessoais',
    subtitle: 'Nome, CPF, contato e senha',
  },
  {
    id: 2,
    title: 'Dados Bancários',
    subtitle: 'Salário/diária, conta e PIX',
  },
  {
    id: 3,
    title: 'Telas & Permissões',
    subtitle: 'O que pode ver e fazer',
  },
];

const BANCOS_OPTIONS = [
  { value: '', label: 'Selecione o banco...' },
  { value: '260|Nubank', label: '260 — Nubank' },
  { value: '341|Itaú Unibanco', label: '341 — Itaú Unibanco' },
  { value: '237|Bradesco', label: '237 — Bradesco' },
  { value: '001|Banco do Brasil', label: '001 — Banco do Brasil' },
  { value: '033|Santander', label: '033 — Santander' },
  { value: '104|Caixa Econômica Federal', label: '104 — Caixa Econômica Federal' },
  { value: '077|Banco Inter', label: '077 — Banco Inter' },
  { value: '336|C6 Bank', label: '336 — C6 Bank' },
  { value: '323|Mercado Pago', label: '323 — Mercado Pago' },
  { value: '290|PagBank', label: '290 — PagBank' },
  { value: '380|PicPay', label: '380 — PicPay' },
  { value: '748|Sicredi', label: '748 — Sicredi' },
  { value: '756|Sicoob', label: '756 — Sicoob' },
  { value: '208|BTG Pactual', label: '208 — BTG Pactual' },
  { value: '422|Banco Safra', label: '422 — Banco Safra' },
  { value: '212|Banco Original', label: '212 — Banco Original' },
  { value: '655|Neon / Votorantim', label: '655 — Neon / Votorantim' },
];

const TIPO_CONTA_OPTIONS = [
  { value: 'corrente', label: 'Conta Corrente' },
  { value: 'poupanca', label: 'Conta Poupança' },
  { value: 'salario', label: 'Conta Salário' },
  { value: 'pagamento', label: 'Conta Pagamento / Digital' },
];

const TIPO_PIX_OPTIONS = [
  { value: 'cpf', label: 'CPF' },
  { value: 'telefone', label: 'Celular / Telefone' },
  { value: 'email', label: 'E-mail' },
  { value: 'aleatoria', label: 'Chave Aleatória' },
];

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

function formatTelefoneInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
}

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

export function AddColaboradorModal({
  open,
  departamento,
  catalogoModulos = [],
  onClose,
  onSuccess,
}: AddColaboradorModalProps) {
  const [step, setStep] = useState<WizardStep>(1);

  // Etapa 1: Dados Pessoais & Acesso
  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [cargo, setCargo] = useState('');
  const [email, setEmail] = useState('');
  const [telefone, setTelefone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const hasLoginCredentials =
    email.trim() !== '' || password.trim() !== '';
  const totalSteps = hasLoginCredentials ? 3 : 2;

  // Etapa 2: Remuneração, Dados Bancários & PIX
  const [modalidadeRemuneracao, setModalidadeRemuneracao] =
    useState<ModalidadeRemuneracao>('fixo');
  const [valorRemuneracao, setValorRemuneracao] = useState('');
  const [bancoNome, setBancoNome] = useState('');
  const [bancoCodigo, setBancoCodigo] = useState('');
  const [tipoConta, setTipoConta] = useState<
    'corrente' | 'poupanca' | 'salario' | 'pagamento'
  >('corrente');
  const [agencia, setAgencia] = useState('');
  const [conta, setConta] = useState('');
  const [digitoConta, setDigitoConta] = useState('');
  const [titularNome, setTitularNome] = useState('');
  const [titularCpf, setTitularCpf] = useState('');
  const [tipoChavePix, setTipoChavePix] = useState<
    'cpf' | 'email' | 'telefone' | 'aleatoria'
  >('cpf');
  const [chavePix, setChavePix] = useState('');

  // Etapa 3: Permissões por Página e Ação
  const [permissoes, setPermissoes] = useState<PermissoesPorPaginaMap>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Módulos vinculados a ESTE departamento com suas páginas internas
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

  // Inicializa o checklist ao abrir o modal
  useEffect(() => {
    if (open) {
      setStep(1);
      setPermissoes(
        buildDefaultPermissoesForRole(
          'operador',
          todasPaginasDoDepartamento,
          departamento.codigo
        )
      );
    }
  }, [open, departamento.id, departamento.codigo, todasPaginasDoDepartamento]);

  const handleRestoreDefaults = () => {
    setPermissoes(
      buildDefaultPermissoesForRole(
        'operador',
        todasPaginasDoDepartamento,
        departamento.codigo
      )
    );
  };

  const paginasVisiveisSlugs = useMemo<string[]>(() => {
    return todasPaginasDoDepartamento
      .filter((p) => permissoes[p.slug]?.view)
      .map((p) => p.slug);
  }, [todasPaginasDoDepartamento, permissoes]);

  const modulosAtivosDerivados = useMemo<string[]>(() => {
    return modulosDoDepartamento
      .filter((m) => m.subpaginas.some((p) => permissoes[p.slug]?.view))
      .map((m) => m.slug);
  }, [modulosDoDepartamento, permissoes]);

  const resetForm = () => {
    setStep(1);
    setNome('');
    setCpf('');
    setCargo('');
    setEmail('');
    setTelefone('');
    setPassword('');
    setShowPassword(false);
    setModalidadeRemuneracao('fixo');
    setValorRemuneracao('');
    setBancoNome('');
    setBancoCodigo('');
    setTipoConta('corrente');
    setAgencia('');
    setConta('');
    setDigitoConta('');
    setTitularNome('');
    setTitularCpf('');
    setTipoChavePix('cpf');
    setChavePix('');
    setPermissoes(
      buildDefaultPermissoesForRole(
        'operador',
        todasPaginasDoDepartamento,
        departamento.codigo
      )
    );
  };

  const handleClose = () => {
    if (isSubmitting) return;
    resetForm();
    onClose();
  };

  const validateStep1 = (): boolean => {
    const cleanNome = nome.trim();
    const cleanCpfDigits = cpf.replace(/\D/g, '');
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();
    const cleanTelefoneDigits = telefone.replace(/\D/g, '');

    if (!cleanNome || cleanNome.length < 2) {
      toast.error('Informe o nome completo do colaborador (mínimo 2 caracteres).');
      return false;
    }
    if (!cleanCpfDigits) {
      toast.error('Informe o CPF do colaborador (campo obrigatório).');
      return false;
    }
    if (cleanCpfDigits.length !== 11 || !isValidCpf(cleanCpfDigits)) {
      toast.error('Informe um CPF válido para o colaborador.');
      return false;
    }
    if (
      cleanTelefoneDigits !== '' &&
      (cleanTelefoneDigits.length < 10 ||
        cleanTelefoneDigits.length > 11 ||
        /^(\d)\1+$/.test(cleanTelefoneDigits) ||
        Number(cleanTelefoneDigits.slice(0, 2)) < 11)
    ) {
      toast.error('Informe um número de telefone/WhatsApp válido com DDD.');
      return false;
    }

    // Se preencheu e-mail ou senha, valida ambos; se deixou ambos em branco, cadastra sem login
    if (cleanEmail !== '' || cleanPassword !== '') {
      if (!cleanEmail || !cleanEmail.includes('@')) {
        toast.error(
          'Informe um e-mail corporativo válido ou limpe a senha para cadastrar sem login.'
        );
        return false;
      }
      if (!password || password.length < 6) {
        toast.error(
          'A senha inicial deve ter pelo menos 6 caracteres (ou deixe e-mail e senha em branco para cadastrar sem login).'
        );
        return false;
      }
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    const cleanTitularCpf = titularCpf.replace(/\D/g, '');
    if (
      cleanTitularCpf !== '' &&
      (cleanTitularCpf.length !== 11 || !isValidCpf(cleanTitularCpf))
    ) {
      toast.error('Informe um CPF válido (11 dígitos) para o titular da conta.');
      return false;
    }
    return true;
  };

  const handleNextStep = () => {
    if (step === 1) {
      if (!validateStep1()) return;
      if (!titularNome.trim()) {
        setTitularNome(nome.trim());
      }
      if (!titularCpf.trim()) {
        setTitularCpf(cpf);
      }
      setStep(2);
    } else if (step === 2) {
      if (!validateStep2()) return;
      if (!hasLoginCredentials) {
        void handleSubmit();
        return;
      }
      setStep(3);
    }
  };

  const handleGoToStep = (target: WizardStep) => {
    if (target === 3 && !hasLoginCredentials) {
      return;
    }
    if (target < step) {
      setStep(target);
      return;
    }
    if (target === 2 && validateStep1()) {
      if (!titularNome.trim()) {
        setTitularNome(nome.trim());
      }
      if (!titularCpf.trim()) {
        setTitularCpf(cpf);
      }
      setStep(2);
    } else if (
      target === 3 &&
      hasLoginCredentials &&
      validateStep1() &&
      validateStep2()
    ) {
      setStep(3);
    }
  };

  const handleSelectBancoOption = (val: string) => {
    if (!val) {
      setBancoCodigo('');
      setBancoNome('');
      return;
    }
    const [cod, nomeBanco] = val.split('|');
    setBancoCodigo(cod || '');
    setBancoNome(nomeBanco || '');
  };

  const handleAutofillPix = (tipo: 'cpf' | 'email' | 'telefone' | 'aleatoria') => {
    setTipoChavePix(tipo);
    const cpfParaPix = titularCpf.trim() || cpf.trim();
    if (tipo === 'cpf' && cpfParaPix) {
      setChavePix(cpfParaPix);
    } else if (tipo === 'email' && email.trim()) {
      setChavePix(email.trim().toLowerCase());
    } else if (tipo === 'telefone' && telefone.trim()) {
      setChavePix(telefone.trim());
    }
  };

  const handleSubmit = async () => {
    if (!validateStep1() || !validateStep2()) return;

    if (hasLoginCredentials && paginasVisiveisSlugs.length === 0) {
      toast.error(
        'Selecione pelo menos 1 página com permissão de Visualizar para o colaborador.'
      );
      return;
    }

    const cleanNome = nome.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanCargo = cargo.trim();
    const cleanTelefone = telefone.trim();
    const cleanCpf = cpf.replace(/\D/g, '');
    const cleanTitularCpf = titularCpf.replace(/\D/g, '') || cleanCpf;
    const valorNumerico = parseBrlCurrencyToNumber(valorRemuneracao);

    const hasBankInfo =
      bancoNome.trim() !== '' ||
      agencia.trim() !== '' ||
      conta.trim() !== '' ||
      chavePix.trim() !== '';

    setIsSubmitting(true);
    try {
      await criarColaboradorNoDepartamento({
        nome: cleanNome,
        cpf: cleanCpf,
        cargo: cleanCargo || 'Colaborador',
        ...(hasLoginCredentials
          ? {
              email: cleanEmail,
              password,
              role: 'operador',
              modulos: modulosAtivosDerivados,
              paginas: paginasVisiveisSlugs,
              permissoes,
            }
          : {}),
        telefone: cleanTelefone,
        departamento_id: departamento.id,
        tipo_contratacao: modalidadeRemuneracao === 'diarista' ? 'diarista' : 'clt',
        modalidade_remuneracao: modalidadeRemuneracao,
        remuneracao: {
          modalidade: modalidadeRemuneracao,
          tipo_remuneracao:
            modalidadeRemuneracao === 'diarista' ? 'diaria' : 'mensal',
          salario_base: valorNumerico,
        },
        ...(hasBankInfo
          ? {
              dados_bancarios: {
                banco_nome: bancoNome.trim(),
                banco_codigo: bancoCodigo.trim(),
                agencia: agencia.trim(),
                conta: conta.trim(),
                digito_conta: digitoConta.trim(),
                tipo_conta: tipoConta,
                tipo_chave_pix: chavePix.trim() ? tipoChavePix : '',
                chave_pix: chavePix.trim(),
                titular_nome: titularNome.trim() || cleanNome,
                titular_cpf: cleanTitularCpf,
              },
            }
          : {}),
      });

      toast.success(`Colaborador "${cleanNome}" adicionado com sucesso!`);
      resetForm();
      onClose();
      onSuccess();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Não foi possível cadastrar o colaborador.'
      );
    } finally {
      setIsSubmitting(false);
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
              onClick={handleClose}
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
              {/* Header Fixo */}
              <div className="px-6 pt-5 pb-4 border-b border-slate-100 space-y-4 bg-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                      <UserPlus className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-black text-slate-900 tracking-tight leading-tight">
                          Adicionar Colaborador
                        </h2>
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                          {departamento.nome} ({departamento.codigo})
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 font-medium mt-0.5">
                        Etapa {step} de {totalSteps} — {STEPS[step - 1].subtitle}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={isSubmitting}
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Stepper Visual de 3 Etapas */}
                <div className="grid grid-cols-3 gap-2">
                  {STEPS.map((s) => {
                    const isSkippedStep3 = s.id === 3 && !hasLoginCredentials;
                    const isCurrent = step === s.id;
                    const isCompleted = !isSkippedStep3 && step > s.id;

                    return (
                      <button
                        key={s.id}
                        type="button"
                        disabled={isSkippedStep3}
                        onClick={() => handleGoToStep(s.id)}
                        className={`flex items-center gap-2.5 p-2.5 rounded-2xl border text-left transition-all ${
                          isSkippedStep3
                            ? 'bg-slate-50/50 border-dashed border-slate-200 text-slate-300 cursor-not-allowed opacity-70'
                            : isCurrent
                            ? 'bg-blue-50/70 border-blue-600 text-blue-950 shadow-2xs cursor-pointer'
                            : isCompleted
                            ? 'bg-emerald-50/50 border-emerald-200 text-emerald-900 hover:bg-emerald-50 cursor-pointer'
                            : 'bg-slate-50 border-slate-200/80 text-slate-400 hover:bg-slate-100/70 cursor-pointer'
                        }`}
                      >
                        <div
                          className={`w-6 h-6 rounded-xl text-[11px] font-black flex items-center justify-center shrink-0 transition-colors ${
                            isSkippedStep3
                              ? 'bg-slate-100 text-slate-400'
                              : isCurrent
                              ? 'bg-blue-600 text-white'
                              : isCompleted
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {isCompleted ? (
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          ) : (
                            s.id
                          )}
                        </div>
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-black truncate leading-tight ${
                              isSkippedStep3
                                ? 'text-slate-400 line-through'
                                : isCurrent
                                ? 'text-blue-950'
                                : isCompleted
                                ? 'text-emerald-900'
                                : 'text-slate-500'
                            }`}
                          >
                            {s.title}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate hidden sm:block">
                            {isSkippedStep3
                              ? 'Dispensado (sem login)'
                              : s.subtitle}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Conteúdo da Etapa Atual */}
              <div className="flex-1 overflow-y-auto p-6">
                <AnimatePresence mode="wait">
                  {/* =========================================================
                      ETAPA 1: DADOS PESSOAIS, CONTATO E SENHA
                  ========================================================== */}
                  {step === 1 && (
                    <motion.div
                      key="step-1"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      transition={{ duration: 0.18 }}
                      className="space-y-4"
                    >
                      {/* Card do Departamento de Destino */}
                      <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700">
                            <Building2 className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              Departamento de Destino
                            </p>
                            <p className="text-sm font-black text-slate-900">
                              {departamento.nome}
                            </p>
                          </div>
                        </div>
                        <span className="px-3 py-1 rounded-xl text-xs font-mono font-bold bg-white text-slate-700 border border-slate-200">
                          {departamento.codigo}
                        </span>
                      </div>

                      {/* Nome Completo e CPF Obrigatório */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                        <div className="sm:col-span-7">
                          <label
                            htmlFor="colab-nome"
                            className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5"
                          >
                            <User className="w-3.5 h-3.5 text-slate-400" />
                            <span>Nome Completo do Colaborador *</span>
                          </label>
                          <input
                            id="colab-nome"
                            type="text"
                            required
                            value={nome}
                            onChange={(e) => setNome(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleNextStep();
                              }
                            }}
                            placeholder="Ex: Carlos Oliveira"
                            className={inputClass}
                            autoFocus
                          />
                        </div>

                        <div className="sm:col-span-5">
                          <label
                            htmlFor="colab-cpf"
                            className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5"
                          >
                            <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                            <span>CPF do Colaborador *</span>
                          </label>
                          <input
                            id="colab-cpf"
                            type="text"
                            inputMode="numeric"
                            maxLength={14}
                            required
                            value={cpf}
                            onChange={(e) =>
                              setCpf(formatCpfInput(e.target.value))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleNextStep();
                              }
                            }}
                            placeholder="000.000.000-00"
                            className={`${inputClass} font-mono`}
                          />
                        </div>
                      </div>

                      {/* Cargo e Telefone */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="colab-cargo"
                            className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5"
                          >
                            <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                            <span>Cargo / Função no Setor</span>
                          </label>
                          <input
                            id="colab-cargo"
                            type="text"
                            value={cargo}
                            onChange={(e) => setCargo(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleNextStep();
                              }
                            }}
                            placeholder="Ex: Supervisor de Estoque"
                            className={inputClass}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="colab-telefone"
                            className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5"
                          >
                            <Phone className="w-3.5 h-3.5 text-slate-400" />
                            <span>Telefone / WhatsApp</span>
                          </label>
                          <input
                            id="colab-telefone"
                            type="tel"
                            inputMode="numeric"
                            maxLength={15}
                            value={telefone}
                            onChange={(e) =>
                              setTelefone(formatTelefoneInput(e.target.value))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleNextStep();
                              }
                            }}
                            placeholder="(11) 99999-9999"
                            className={inputClass}
                          />
                        </div>
                      </div>

                      {/* E-mail e Senha Inicial (Opcionais) */}
                      <div className="space-y-2">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <label
                                htmlFor="colab-email"
                                className="text-xs font-bold text-slate-700 flex items-center gap-1.5"
                              >
                                <Mail className="w-3.5 h-3.5 text-slate-400" />
                                <span>E-mail Corporativo (Login)</span>
                              </label>
                              <span className="text-[10px] font-semibold text-slate-400">
                                Opcional
                              </span>
                            </div>
                            <input
                              id="colab-email"
                              type="email"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleNextStep();
                                }
                              }}
                              placeholder="nome@imperialpizza.com (opcional)"
                              className={inputClass}
                            />
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <label
                                htmlFor="colab-password"
                                className="text-xs font-bold text-slate-700 flex items-center gap-1.5"
                              >
                                <Lock className="w-3.5 h-3.5 text-slate-400" />
                                <span>Senha Inicial</span>
                              </label>

                              <div className="flex items-center gap-2">
                                <span className="text-[10px] font-semibold text-slate-400">
                                  Opcional
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPassword('Imperial@123');
                                    setShowPassword(true);
                                  }}
                                  className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 hover:underline cursor-pointer"
                                >
                                  <KeyRound className="w-3 h-3" />
                                  <span>Padrão</span>
                                </button>
                              </div>
                            </div>

                            <div className="relative">
                              <input
                                id="colab-password"
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleNextStep();
                                  }
                                }}
                                placeholder="Sem senha (ou mín. 6 caracteres)"
                                className={`${inputClass} pr-10`}
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                tabIndex={-1}
                                className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                              >
                                {showPassword ? (
                                  <EyeOff className="w-4 h-4" />
                                ) : (
                                  <Eye className="w-4 h-4" />
                                )}
                              </button>
                            </div>
                          </div>
                        </div>

                        <p className="text-[11px] text-slate-500 font-medium px-1">
                          {hasLoginCredentials
                            ? 'Com e-mail e senha preenchidos, o colaborador terá acesso ao sistema e você definirá as permissões na Etapa 3.'
                            : 'Sem e-mail e senha, o colaborador será cadastrado apenas na equipe do setor (a Etapa 3 de Telas & Permissões não será necessária).'}
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {/* =========================================================
                      ETAPA 2: DADOS BANCÁRIOS & CHAVE PIX
                  ========================================================== */}
                  {step === 2 && (
                    <motion.div
                      key="step-2"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      transition={{ duration: 0.18 }}
                      className="space-y-4"
                    >
                      {/* Bloco Regime (Fixo vs Diarista) + Valor do Salário / Valor da Diária */}
                      <div className="p-4 rounded-2xl bg-blue-50/40 border border-blue-200/80 space-y-3.5">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                            <DollarSign className="w-4 h-4 text-blue-600" />
                            <span>Vínculo &amp; Remuneração</span>
                          </span>
                          <span className="text-[10px] font-bold text-blue-700 bg-white px-2 py-0.5 rounded-lg border border-blue-200/80">
                            {modalidadeRemuneracao === 'fixo'
                              ? 'Pagamento Mensal'
                              : 'Pagamento por Diária'}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                          {/* Seletor Fixo vs Diarista */}
                          <div className="sm:col-span-6">
                            <span className="block text-xs font-bold text-slate-700 mb-1.5">
                              Tipo de Vínculo
                            </span>
                            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-white border border-slate-200/90">
                              <button
                                type="button"
                                onClick={() => setModalidadeRemuneracao('fixo')}
                                className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-black transition-all cursor-pointer ${
                                  modalidadeRemuneracao === 'fixo'
                                    ? 'bg-slate-900 text-white shadow-xs'
                                    : 'text-slate-600 hover:bg-slate-100'
                                }`}
                              >
                                <Briefcase className="w-3.5 h-3.5 shrink-0" />
                                <span>Fixo</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setModalidadeRemuneracao('diarista')
                                }
                                className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-black transition-all cursor-pointer ${
                                  modalidadeRemuneracao === 'diarista'
                                    ? 'bg-amber-500 text-white shadow-xs'
                                    : 'text-slate-600 hover:bg-slate-100'
                                }`}
                              >
                                <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                                <span>Diarista</span>
                              </button>
                            </div>
                          </div>

                          {/* Campo dinâmico: Valor do Salário (Fixo) ou Valor da Diária (Diarista) */}
                          <div className="sm:col-span-6">
                            <label
                              htmlFor="colab-remuneracao-valor"
                              className="block text-xs font-bold text-slate-700 mb-1.5"
                            >
                              {modalidadeRemuneracao === 'fixo'
                                ? 'Valor do Salário (R$)'
                                : 'Valor da Diária (R$)'}
                            </label>
                            <div className="relative">
                              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-xs font-black text-slate-400">
                                R$
                              </span>
                              <input
                                id="colab-remuneracao-valor"
                                type="text"
                                inputMode="numeric"
                                value={valorRemuneracao}
                                onChange={(e) =>
                                  setValorRemuneracao(
                                    formatBrlCurrencyInput(e.target.value)
                                  )
                                }
                                placeholder={
                                  modalidadeRemuneracao === 'fixo'
                                    ? '2.500,00'
                                    : '120,00'
                                }
                                className="w-full pl-10 pr-16 py-3 rounded-2xl border border-slate-200 text-xs font-mono font-black focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10 bg-white text-slate-900 transition-all"
                              />
                              <span className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-[10px] font-bold text-slate-400">
                                {modalidadeRemuneracao === 'fixo'
                                  ? '/mês'
                                  : '/dia'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Instituição / Banco (Select) e Tipo de Conta */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <div className="sm:col-span-7">
                          <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                            <Landmark className="w-3.5 h-3.5 text-slate-400" />
                            <span>Instituição / Banco</span>
                          </label>
                          <CustomSelect
                            value={
                              bancoCodigo && bancoNome
                                ? `${bancoCodigo}|${bancoNome}`
                                : ''
                            }
                            onChange={handleSelectBancoOption}
                            options={BANCOS_OPTIONS}
                            fullWidth
                            className="w-full bg-slate-50/70 hover:bg-slate-50 border-slate-200 text-slate-800 text-xs py-3 rounded-2xl"
                            activeColorClass="bg-slate-50/70 border-slate-200 text-slate-800"
                          />
                        </div>

                        <div className="sm:col-span-5">
                          <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                            <Wallet className="w-3.5 h-3.5 text-slate-400" />
                            <span>Tipo de Conta</span>
                          </label>
                          <CustomSelect
                            value={tipoConta}
                            onChange={(val) =>
                              setTipoConta(
                                val as
                                  | 'corrente'
                                  | 'poupanca'
                                  | 'salario'
                                  | 'pagamento'
                              )
                            }
                            options={TIPO_CONTA_OPTIONS}
                            fullWidth
                            className="w-full bg-slate-50/70 hover:bg-slate-50 border-slate-200 text-slate-800 text-xs py-3 rounded-2xl"
                            activeColorClass="bg-slate-50/70 border-slate-200 text-slate-800"
                          />
                        </div>
                      </div>

                      {/* Agência, Conta e Dígito */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <div className="sm:col-span-4">
                          <label
                            htmlFor="bank-agencia"
                            className="block text-xs font-bold text-slate-700 mb-1.5"
                          >
                            Agência
                          </label>
                          <input
                            id="bank-agencia"
                            type="text"
                            value={agencia}
                            onChange={(e) => setAgencia(e.target.value)}
                            placeholder="0001"
                            className={`${inputClass} font-mono`}
                          />
                        </div>

                        <div className="sm:col-span-6">
                          <label
                            htmlFor="bank-conta"
                            className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5"
                          >
                            <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                            <span>Número da Conta</span>
                          </label>
                          <input
                            id="bank-conta"
                            type="text"
                            value={conta}
                            onChange={(e) => setConta(e.target.value)}
                            placeholder="1234567"
                            className={`${inputClass} font-mono`}
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label
                            htmlFor="bank-digito"
                            className="block text-xs font-bold text-slate-700 mb-1.5"
                          >
                            Dígito
                          </label>
                          <input
                            id="bank-digito"
                            type="text"
                            maxLength={2}
                            value={digitoConta}
                            onChange={(e) => setDigitoConta(e.target.value)}
                            placeholder="8"
                            className={`${inputClass} font-mono text-center`}
                          />
                        </div>
                      </div>

                      {/* Titular da Conta e CPF */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="bank-titular"
                            className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5"
                          >
                            <User className="w-3.5 h-3.5 text-slate-400" />
                            <span>Nome do Titular</span>
                          </label>
                          <input
                            id="bank-titular"
                            type="text"
                            value={titularNome}
                            onChange={(e) => setTitularNome(e.target.value)}
                            placeholder={nome || 'Nome completo do titular'}
                            className={inputClass}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="bank-cpf"
                            className="block text-xs font-bold text-slate-700 mb-1.5"
                          >
                            CPF do Titular
                          </label>
                          <input
                            id="bank-cpf"
                            type="text"
                            value={titularCpf}
                            onChange={(e) =>
                              setTitularCpf(formatCpfInput(e.target.value))
                            }
                            placeholder="000.000.000-00"
                            className={`${inputClass} font-mono`}
                          />
                        </div>
                      </div>

                      {/* Bloco PIX com autopreenchimento inteligente */}
                      <div className="p-4 rounded-2xl bg-emerald-50/40 border border-emerald-200/80 space-y-3">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <span className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                            <QrCode className="w-4 h-4 text-emerald-600" />
                            <span>Chave PIX Principal</span>
                          </span>

                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-bold text-emerald-700">
                              Usar do cadastro:
                            </span>
                            {(titularCpf || cpf) && (
                              <button
                                type="button"
                                onClick={() => handleAutofillPix('cpf')}
                                className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition-colors cursor-pointer"
                              >
                                CPF
                              </button>
                            )}
                            {email && (
                              <button
                                type="button"
                                onClick={() => handleAutofillPix('email')}
                                className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition-colors cursor-pointer"
                              >
                                E-mail
                              </button>
                            )}
                            {telefone && (
                              <button
                                type="button"
                                onClick={() => handleAutofillPix('telefone')}
                                className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition-colors cursor-pointer"
                              >
                                Telefone
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                          <div className="sm:col-span-4">
                            <CustomSelect
                              value={tipoChavePix}
                              onChange={(val) =>
                                handleAutofillPix(
                                  val as
                                    | 'cpf'
                                    | 'email'
                                    | 'telefone'
                                    | 'aleatoria'
                                )
                              }
                              options={TIPO_PIX_OPTIONS}
                              fullWidth
                              className="w-full bg-white hover:bg-slate-50 border-emerald-200 text-slate-800 text-xs py-3 rounded-2xl"
                              activeColorClass="bg-white border-emerald-200 text-slate-800"
                            />
                          </div>

                          <div className="sm:col-span-8">
                            <input
                              type="text"
                              value={chavePix}
                              onChange={(e) => {
                                const val = e.target.value;
                                if (tipoChavePix === 'telefone') {
                                  setChavePix(formatTelefoneInput(val));
                                } else if (tipoChavePix === 'cpf') {
                                  setChavePix(formatCpfInput(val));
                                } else {
                                  setChavePix(val);
                                }
                              }}
                              placeholder="Informe a chave PIX para recebimentos..."
                              className={`${inputClass} bg-white border-emerald-200`}
                            />
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* =========================================================
                      ETAPA 3: TELAS & PERMISSÕES POR AÇÃO (EM ABAS)
                  ========================================================== */}
                  {step === 3 && (
                    <motion.div
                      key="step-3"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      transition={{ duration: 0.18 }}
                      className="space-y-4"
                    >
                      <PermissoesChecklistEditor
                        departamentoNome={departamento.nome}
                        departamentoCodigo={departamento.codigo}
                        modulosDoDepartamento={modulosDoDepartamento}
                        permissoes={permissoes}
                        onChange={setPermissoes}
                        onRestoreDefaults={handleRestoreDefaults}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Footer Fixo com Navegação entre Etapas */}
              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between gap-3">
                <div>
                  {step > 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setStep((prev) => (prev - 1) as WizardStep)
                      }
                      disabled={isSubmitting}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Voltar</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleClose}
                      disabled={isSubmitting}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      Cancelar
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  {step < totalSteps ? (
                    <button
                      type="button"
                      onClick={handleNextStep}
                      className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-xs font-black transition-all shadow-md shadow-blue-600/25 inline-flex items-center gap-2 cursor-pointer"
                    >
                      <span>
                        {step === 1
                          ? 'Continuar para Dados Bancários'
                          : 'Continuar para Telas & Permissões'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={isSubmitting}
                      className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-xs font-black transition-all shadow-md shadow-blue-600/25 inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Cadastrando...</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-4 h-4" />
                          <span>Finalizar e Adicionar Colaborador</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}
