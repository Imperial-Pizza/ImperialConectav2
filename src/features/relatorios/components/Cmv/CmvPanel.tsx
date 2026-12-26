'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DollarSign,
  TrendingUp,
  Layers,
  Package,
  Info,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  ShieldAlert,
  Percent,
  Lock,
  Loader2,
  RefreshCw,
  MoreHorizontal,
  BarChart3,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { estoqueApi } from '@/features/estoque/apis/estoqueApi';
import { getToken } from '@/lib/auth';
import { formatCurrency, formatPercent } from '@/features/estoque/utils/format';
import { META_CMV } from '@/features/estoque/utils/constants';
import { type UseCmvReturn } from '../../hooks/useCmv';
import { CmvDateRangePicker, formatarDataLegivel } from './CmvDateRangePicker';
import type { UseEstoqueReturn } from '@/features/estoque/hooks/useEstoque';

interface CmvPanelProps {
  cmv: UseCmvReturn;
  estoque?: UseEstoqueReturn;
  onNavigateToEstoque?: () => void;
}

function formatarTempoRelativoSync(dataSync: Date | null, tick: number): string {
  void tick;
  if (!dataSync) return '';
  const diffSeg = Math.max(0, Math.floor((Date.now() - dataSync.getTime()) / 1000));
  if (diffSeg < 60) return 'agora mesmo';
  const mins = Math.floor(diffSeg / 60);
  if (mins < 60) return `há ${mins} min`;
  const horas = Math.floor(mins / 60);
  return `há ${horas}h`;
}

function obterNomeUsuarioToken(): string {
  try {
    const token = getToken();
    if (!token) return 'Arthur';
    const parts = token.split('.');
    if (parts.length !== 3) return 'Arthur';
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payload = JSON.parse(atob(padded));
    return String(payload?.name || payload?.nome || payload?.username || 'Arthur');
  } catch {
    return 'Arthur';
  }
}

export function CmvPanel({ cmv, estoque, onNavigateToEstoque }: CmvPanelProps) {
  const {
    periodo,
    setPeriodo,
    valores,
    resultado,
    puxarDoEstoqueReal,
    configPeriodo,
    dataInicio,
    dataFim,
    mesReferencia,
    selecionarMes,
    navegarMes,
    atualizarIntervaloDatas,
    carregando,
  } = cmv;

  const [mostrarFormula, setMostrarFormula] = useState(false);
  const [menuMobileAberto, setMenuMobileAberto] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);
  const [ultimaSync, setUltimaSync] = useState<Date | null>(null);
  const [syncTick, setSyncTick] = useState(0);
  const [modalFechamentoAberto, setModalFechamentoAberto] = useState(false);
  const [responsavelFechamento, setResponsavelFechamento] = useState(() =>
    obterNomeUsuarioToken()
  );
  const [observacoesFechamento, setObservacoesFechamento] = useState('');
  const [salvandoFechamento, setSalvandoFechamento] = useState(false);

  const formulaRef = useRef<HTMLDivElement>(null);
  const menuMobileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ultimaSync) return;
    const timer = window.setInterval(() => setSyncTick((t) => t + 1), 30_000);
    return () => window.clearInterval(timer);
  }, [ultimaSync]);

  useEffect(() => {
    function handleOutside(e: MouseEvent | TouchEvent) {
      const target = e.target as Node;
      if (formulaRef.current && !formulaRef.current.contains(target)) {
        setMostrarFormula(false);
      }
      if (menuMobileRef.current && !menuMobileRef.current.contains(target)) {
        setMenuMobileAberto(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMostrarFormula(false);
        setMenuMobileAberto(false);
      }
    }
    if (mostrarFormula || menuMobileAberto) {
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('touchstart', handleOutside);
      document.addEventListener('keydown', handleEsc);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [mostrarFormula, menuMobileAberto]);

  const isCmvOtimo =
    resultado.cmvPercentual >= META_CMV.min && resultado.cmvPercentual <= META_CMV.max;
  const isCmvCritico = resultado.cmvPercentual > META_CMV.max;

  const totalInsumosControle = estoque?.items?.length || 0;
  const nomePeriodoCurto = configPeriodo.nome.split(' (')[0];

  const handleSincronizarEstoque = () => {
    setSincronizando(true);
    puxarDoEstoqueReal();
    setUltimaSync(new Date());
    toast.success('Valores de CMV sincronizados com o Controle de Estoque.');
    window.setTimeout(() => setSincronizando(false), 500);
  };

  const handleConfirmarFechamento = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = responsavelFechamento.trim();
    if (!resp) {
      toast.error('Informe o responsável pelo fechamento.');
      return;
    }

    setSalvandoFechamento(true);
    try {
      const ini = valores.dataInicio || dataInicio;
      const fim = valores.dataFim || dataFim;
      await estoqueApi.fecharCmv({
        periodo,
        dataInicio: ini,
        dataFim: fim,
        estoqueInicial: valores.estoqueInicial,
        comprasPeriodo: valores.comprasPeriodo,
        estoqueFinal: valores.estoqueFinal,
        cmvValor: resultado.cmvGlobal,
        faturamentoTotal: valores.faturamentoTotal,
        cmvPercentual: resultado.cmvPercentual,
        margemValor: resultado.margemContribuicao,
        statusDiagnostico: resultado.statusCmv,
        responsavel: resp,
        observacoes: observacoesFechamento.trim() || undefined,
      });
      toast.success('Fechamento de CMV gravado com sucesso!');
      setModalFechamentoAberto(false);
      setObservacoesFechamento('');
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao gravar fechamento de CMV.');
    } finally {
      setSalvandoFechamento(false);
    }
  };

  const isSyncBusy = sincronizando || carregando;
  const labelUltimaSync = formatarTempoRelativoSync(ultimaSync, syncTick);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22 }}
      className="space-y-6"
    >
      {/* 1. Header Principal – Padrão SaaS Limpo */}
      <header className="relative z-30 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,24,40,0.05)] space-y-4">
        <div className="flex items-start sm:items-center justify-between gap-4">
          {/* Identidade e Metadados */}
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div
              aria-hidden="true"
              className="w-10 h-10 rounded-lg bg-orange-50 border border-orange-100 text-orange-600 flex items-center justify-center shrink-0"
            >
              <BarChart3 className="w-5 h-5 stroke-[2]" />
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-[21px] font-semibold text-slate-900 tracking-tight leading-tight">
                  Cálculo de CMV Global
                </h1>

                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                  {nomePeriodoCurto}
                </span>

                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="tabular-nums">Estoque real · {totalInsumosControle}</span>
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-[13px] text-slate-500">
                <span className="truncate">{configPeriodo.subtitulo}</span>

                {/* Ícone ⓘ com Popover/Tooltip da Fórmula */}
                <div
                  ref={formulaRef}
                  onMouseEnter={() => setMostrarFormula(true)}
                  onMouseLeave={() => setMostrarFormula(false)}
                  className="relative inline-flex items-center shrink-0"
                >
                  <button
                    type="button"
                    aria-label="Ver fórmula de cálculo do CMV"
                    aria-expanded={mostrarFormula}
                    onClick={() => setMostrarFormula((p) => !p)}
                    className={`w-6 h-6 inline-flex items-center justify-center rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 ${
                      mostrarFormula
                        ? 'bg-slate-100 text-slate-800'
                        : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100/80'
                    }`}
                    title="Ver fórmula do CMV"
                  >
                    <Info className="w-3.5 h-3.5" />
                  </button>

                  <AnimatePresence>
                    {mostrarFormula && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.98 }}
                        transition={{ duration: 0.14 }}
                        role="tooltip"
                        className="absolute left-0 sm:left-1/2 sm:-translate-x-1/2 top-full mt-2 w-72 sm:w-80 p-3.5 rounded-xl bg-white border border-slate-200 shadow-xl shadow-slate-900/10 z-50 text-left space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-900">
                            Custo da Mercadoria Vendida
                          </span>
                          <span className="text-slate-400">Fórmula padrão</span>
                        </div>
                        <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200/80 text-xs font-medium text-slate-800 text-center">
                          CMV = Estoque Inicial + Compras − Estoque Final
                        </div>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          Mede o custo real dos insumos consumidos na produção durante o intervalo
                          selecionado.
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>

          {/* Ações à Direita */}
          <div className="flex flex-col items-end gap-1 shrink-0">
            {/* Desktop / Tablet (>= 768px): botões lado a lado */}
            <div className="hidden md:flex items-center gap-2">
              {onNavigateToEstoque && (
                <button
                  type="button"
                  onClick={onNavigateToEstoque}
                  title="Ir para o Controle de Estoque"
                  className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-[13px] font-medium transition-colors inline-flex items-center gap-2 cursor-pointer shadow-[0_1px_2px_rgba(16,24,40,0.04)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
                >
                  <Layers className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>Controle de Estoque</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setModalFechamentoAberto(true)}
                title="Gravar fechamento oficial deste período no histórico"
                className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[13px] font-medium transition-colors inline-flex items-center gap-2 cursor-pointer shadow-[0_1px_2px_rgba(16,24,40,0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500/40"
              >
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>Fechar Período</span>
              </button>

              <button
                type="button"
                onClick={handleSincronizarEstoque}
                disabled={isSyncBusy}
                title="Recalcular e sincronizar os valores com o estoque"
                className="h-9 px-3.5 rounded-lg bg-orange-600 hover:bg-orange-700 active:bg-orange-800 disabled:opacity-60 text-white text-[13px] font-medium transition-colors inline-flex items-center gap-2 cursor-pointer shadow-[0_1px_2px_rgba(16,24,40,0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 shrink-0 ${isSyncBusy ? 'animate-spin' : ''}`}
                />
                <span>{isSyncBusy ? 'Sincronizando...' : 'Sincronizar'}</span>
              </button>
            </div>

            {/* Mobile (< 768px): botão compacto + menu "⋯" com alvo >= 40px */}
            <div ref={menuMobileRef} className="relative flex md:hidden items-center gap-1.5">
              <button
                type="button"
                onClick={() => setModalFechamentoAberto(true)}
                title="Gravar fechamento oficial deste período no histórico"
                className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[13px] font-medium transition-colors inline-flex items-center gap-2 cursor-pointer shadow-[0_1px_2px_rgba(16,24,40,0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500/40"
              >
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>Fechar Período</span>
              </button>

              <button
                type="button"
                onClick={handleSincronizarEstoque}
                disabled={isSyncBusy}
                aria-label="Sincronizar com estoque"
                title="Sincronizar com estoque"
                className="h-10 w-10 sm:w-auto sm:px-3 rounded-lg bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white text-[13px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_1px_2px_rgba(16,24,40,0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
              >
                <RefreshCw
                  className={`w-4 h-4 shrink-0 ${isSyncBusy ? 'animate-spin' : ''}`}
                />
                <span className="hidden sm:inline">Sincronizar</span>
              </button>

              <button
                type="button"
                onClick={() => setMenuMobileAberto((v) => !v)}
                aria-label="Mais ações"
                aria-expanded={menuMobileAberto}
                className="h-10 w-10 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 inline-flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>

              <AnimatePresence>
                {menuMobileAberto && (
                  <motion.div
                    initial={{ opacity: 0, y: 4, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.12 }}
                    role="menu"
                    className="absolute right-0 top-full mt-1.5 w-52 py-1 bg-white border border-slate-200 rounded-xl shadow-lg shadow-slate-900/10 z-50"
                  >
                    {onNavigateToEstoque && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuMobileAberto(false);
                          onNavigateToEstoque();
                        }}
                        className="w-full px-3.5 py-2.5 text-left text-[13px] font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                      >
                        <Layers className="w-4 h-4 text-slate-400" />
                        <span>Controle de Estoque</span>
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuMobileAberto(false);
                        setModalFechamentoAberto(true);
                      }}
                      className="w-full px-3.5 py-2.5 text-left text-[13px] font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <Lock className="w-4 h-4 text-slate-400" />
                      <span>Fechar Período</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuMobileAberto(false);
                        setMostrarFormula((p) => !p);
                      }}
                      className="w-full px-3.5 py-2.5 text-left text-[13px] font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <Info className="w-4 h-4 text-slate-400" />
                      <span>{mostrarFormula ? 'Ocultar fórmula' : 'Ver fórmula do CMV'}</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Barra de Período: Navegação Mensal & Calendário Interativo */}
        <div className="pt-3.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-xs font-medium text-slate-400 hidden sm:inline">
              Período
            </span>
            <CmvDateRangePicker
              periodo={periodo}
              dataInicio={dataInicio}
              dataFim={dataFim}
              mesReferencia={mesReferencia}
              valoresDataInicio={valores.dataInicio}
              valoresDataFim={valores.dataFim}
              onSelectPreset={setPeriodo}
              onSelectMes={selecionarMes}
              onNavegarMes={navegarMes}
              onApplyRange={atualizarIntervaloDatas}
            />
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-400 tabular-nums">
            {carregando && (
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-500">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-600" />
                <span>Atualizando...</span>
              </span>
            )}
            {labelUltimaSync && <span>Última sync: {labelUltimaSync}</span>}
            <span className="text-slate-500 font-medium">
              {configPeriodo.dias} {configPeriodo.dias === 1 ? 'dia apurado' : 'dias apurados'}
            </span>
          </div>
        </div>
      </header>

      {/* 2. Cards de Resumo do CMV */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Estoque Inicial */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-[0_1px_2px_rgba(16,24,40,0.05)] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Estoque Inicial</span>
            <div className="w-8 h-8 rounded-lg bg-slate-50 text-slate-500 border border-slate-200/80 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-semibold text-slate-900 tabular-nums tracking-tight">
              {formatCurrency(valores.estoqueInicial)}
            </p>
            <p className="text-xs text-slate-400">
              {valores.dataInicio
                ? `Saldo em ${formatarDataLegivel(valores.dataInicio)}`
                : 'Saldo no início do período'}
            </p>
          </div>
        </div>

        {/* Card 2: Compras do Período */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-[0_1px_2px_rgba(16,24,40,0.05)] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Compras no Período</span>
            <div className="w-8 h-8 rounded-lg bg-slate-50 text-slate-500 border border-slate-200/80 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-semibold text-slate-900 tabular-nums tracking-tight">
              + {formatCurrency(valores.comprasPeriodo)}
            </p>
            <p className="text-xs text-slate-400">Entradas e reposições com fornecedores</p>
          </div>
        </div>

        {/* Card 3: Estoque Final */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-[0_1px_2px_rgba(16,24,40,0.05)] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Estoque Final</span>
            <div className="w-8 h-8 rounded-lg bg-slate-50 text-slate-500 border border-slate-200/80 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-semibold text-slate-900 tabular-nums tracking-tight">
              − {formatCurrency(valores.estoqueFinal)}
            </p>
            <p className="text-xs text-slate-400">
              {valores.isPeriodoPassado && valores.dataFim
                ? `Saldo em ${formatarDataLegivel(valores.dataFim)}`
                : 'Inventário atual em despensa'}
            </p>
          </div>
        </div>

        {/* Card 4: CMV Apurado (Destaque sutil com acento da marca) */}
        <div className="bg-white border border-orange-200/90 ring-1 ring-orange-500/10 rounded-xl p-5 shadow-[0_1px_2px_rgba(16,24,40,0.05)] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-orange-700">
              CMV Apurado ({nomePeriodoCurto})
            </span>
            <div className="w-8 h-8 rounded-lg bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="space-y-1.5">
            <p className="text-2xl font-semibold text-slate-900 tabular-nums tracking-tight">
              {formatCurrency(resultado.cmvGlobal)}
            </p>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500">Sobre vendas:</span>
              <span
                className={`inline-flex items-center gap-1 font-semibold tabular-nums px-2 py-0.5 rounded-full ${
                  isCmvOtimo
                    ? 'bg-emerald-50 text-emerald-700'
                    : isCmvCritico
                    ? 'bg-red-50 text-red-700'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isCmvOtimo
                      ? 'bg-emerald-500'
                      : isCmvCritico
                      ? 'bg-red-500'
                      : 'bg-amber-500'
                  }`}
                />
                {formatPercent(resultado.cmvPercentual)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Valores do Período e Diagnóstico Operacional */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Painel Esquerdo: Valores do Período */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,24,40,0.05)] space-y-5">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-base font-semibold text-slate-900 tracking-tight">
                  Valores do Período
                </h2>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  {valores.isPeriodoPassado ? 'Histórico do estoque' : 'Ao vivo do estoque'}
                </span>
              </div>
              <p className="text-[13px] text-slate-500">
                Calculado automaticamente a partir dos {totalInsumosControle} insumos cadastrados.
              </p>
            </div>
            <span className="text-xs font-medium tabular-nums px-2.5 py-1 bg-slate-100 text-slate-600 rounded-full shrink-0">
              {configPeriodo.dias} {configPeriodo.dias === 1 ? 'dia' : 'dias'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="cmv-estoqueInicial"
                className="flex items-center justify-between text-xs font-medium text-slate-600 mb-1.5"
              >
                <span>Estoque Inicial</span>
                <Lock className="w-3 h-3 text-slate-400" aria-hidden="true" />
              </label>
              <input
                id="cmv-estoqueInicial"
                type="text"
                readOnly
                disabled
                value={formatCurrency(valores.estoqueInicial)}
                className="w-full h-9 px-3 bg-slate-50 border border-slate-200 rounded-lg text-[13px] tabular-nums font-medium text-slate-800 cursor-not-allowed select-none"
                title="Calculado automaticamente a partir do Controle de Estoque"
              />
            </div>

            <div>
              <label
                htmlFor="cmv-comprasPeriodo"
                className="flex items-center justify-between text-xs font-medium text-slate-600 mb-1.5"
              >
                <span>Compras no Período</span>
                <Lock className="w-3 h-3 text-slate-400" aria-hidden="true" />
              </label>
              <input
                id="cmv-comprasPeriodo"
                type="text"
                readOnly
                disabled
                value={formatCurrency(valores.comprasPeriodo)}
                className="w-full h-9 px-3 bg-slate-50 border border-slate-200 rounded-lg text-[13px] tabular-nums font-medium text-slate-800 cursor-not-allowed select-none"
                title="Apurado a partir das entradas do período"
              />
            </div>

            <div>
              <label
                htmlFor="cmv-estoqueFinal"
                className="flex items-center justify-between text-xs font-medium text-slate-600 mb-1.5"
              >
                <span>Estoque Final</span>
                <Lock className="w-3 h-3 text-slate-400" aria-hidden="true" />
              </label>
              <input
                id="cmv-estoqueFinal"
                type="text"
                readOnly
                disabled
                value={formatCurrency(valores.estoqueFinal)}
                className="w-full h-9 px-3 bg-slate-50 border border-slate-200 rounded-lg text-[13px] tabular-nums font-medium text-slate-800 cursor-not-allowed select-none"
                title="Saldo físico apurado dos insumos cadastrados"
              />
            </div>

            <div>
              <label
                htmlFor="cmv-faturamentoTotal"
                className="flex items-center justify-between text-xs font-medium text-slate-600 mb-1.5"
              >
                <span>Faturamento ({nomePeriodoCurto})</span>
                <Lock className="w-3 h-3 text-slate-400" aria-hidden="true" />
              </label>
              <input
                id="cmv-faturamentoTotal"
                type="text"
                readOnly
                disabled
                value={formatCurrency(valores.faturamentoTotal)}
                className="w-full h-9 px-3 bg-slate-50 border border-slate-200 rounded-lg text-[13px] tabular-nums font-medium text-slate-800 cursor-not-allowed select-none"
                title="Faturamento proporcional ao período selecionado"
              />
            </div>
          </div>

          <div className="p-3.5 bg-slate-50/80 rounded-lg border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>
                Valores sincronizados e somente leitura. Edite movimentações no{' '}
                <strong className="font-medium text-slate-700">Controle de Estoque</strong>.
              </span>
            </div>
            {onNavigateToEstoque && (
              <button
                type="button"
                onClick={onNavigateToEstoque}
                className="text-orange-600 hover:text-orange-700 font-medium inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 rounded"
              >
                <span>Gerenciar insumos</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </section>

        {/* Painel Direito: Diagnóstico & Indicadores */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,24,40,0.05)] flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900 tracking-tight">
                Diagnóstico & Indicadores
              </h2>
              <span
                className={`text-xs font-medium px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 ${
                  isCmvOtimo
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                    : isCmvCritico
                    ? 'bg-red-50 text-red-700 border border-red-200/80'
                    : 'bg-amber-50 text-amber-700 border border-amber-200/80'
                }`}
              >
                {isCmvOtimo ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>CMV saudável</span>
                  </>
                ) : isCmvCritico ? (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>CMV elevado</span>
                  </>
                ) : (
                  <>
                    <Percent className="w-3.5 h-3.5" />
                    <span>Abaixo da faixa</span>
                  </>
                )}
              </span>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-3.5 bg-slate-50/80 rounded-lg border border-slate-200/70">
                <div>
                  <p className="text-[13px] font-medium text-slate-800">
                    % do CMV sobre Faturamento
                  </p>
                  <p className="text-xs text-slate-500">
                    Parcela das vendas consumida por insumos
                  </p>
                </div>
                <span
                  className={`text-sm font-semibold tabular-nums px-2.5 py-1 rounded-md ${
                    isCmvOtimo
                      ? 'text-emerald-700 bg-emerald-100/70'
                      : isCmvCritico
                      ? 'text-red-700 bg-red-100/70'
                      : 'text-amber-700 bg-amber-100/70'
                  }`}
                >
                  {formatPercent(resultado.cmvPercentual)}
                </span>
              </div>

              <div className="flex items-center justify-between p-3.5 bg-slate-50/80 rounded-lg border border-slate-200/70">
                <div>
                  <p className="text-[13px] font-medium text-slate-800">
                    Margem de Contribuição Bruta
                  </p>
                  <p className="text-xs text-slate-500">
                    Saldo após insumos para custos fixos e resultado
                  </p>
                </div>
                <span className="text-base font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(resultado.margemContribuicao)}
                </span>
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Faixa operacional ideal</span>
                  <span className="font-medium tabular-nums text-slate-700">
                    {META_CMV.min}% a {META_CMV.max}%
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden flex gap-0.5">
                  <div className="w-[25%] bg-amber-300" title="Abaixo de 25%" />
                  <div className="w-[10%] bg-emerald-500" title="Faixa ideal (25% - 30%)" />
                  <div className="flex-1 bg-slate-300" title="Acima de 30%" />
                </div>
              </div>
            </div>
          </div>

          <div
            className={`p-3.5 rounded-lg border space-y-1 ${
              isCmvOtimo
                ? 'bg-emerald-50/60 border-emerald-200/80 text-emerald-900'
                : 'bg-amber-50/60 border-amber-200/80 text-slate-800'
            }`}
          >
            <p className="text-[13px] font-semibold flex items-center gap-1.5">
              {isCmvOtimo ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Operação dentro da margem ideal</span>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Margem fora da faixa recomendada</span>
                </>
              )}
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isCmvOtimo
                ? `O CMV apurado de ${formatPercent(resultado.cmvPercentual)} está dentro da meta (${META_CMV.min}%–${META_CMV.max}%), indicando bom controle de porcionamento e compras.`
                : `O CMV apurado de ${formatPercent(resultado.cmvPercentual)} está fora da meta (${META_CMV.min}%–${META_CMV.max}%). Revise fichas técnicas, pesagem e eventuais perdas de estoque.`}
            </p>
          </div>
        </section>
      </div>

      {/* Modal de Confirmação de Fechamento de CMV */}
      <AnimatePresence>
        {modalFechamentoAberto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => !salvandoFechamento && setModalFechamentoAberto(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Gravar Fechamento Oficial de CMV
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Período: {formatarDataLegivel(valores.dataInicio || dataInicio)} até{' '}
                      {formatarDataLegivel(valores.dataFim || dataFim)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={salvandoFechamento}
                  onClick={() => setModalFechamentoAberto(false)}
                  className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleConfirmarFechamento} className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                  <div>
                    <span className="text-slate-500 block">Estoque Inicial</span>
                    <span className="font-bold text-slate-900">
                      {formatCurrency(valores.estoqueInicial)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Compras no Período</span>
                    <span className="font-bold text-slate-900">
                      {formatCurrency(valores.comprasPeriodo)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Estoque Final</span>
                    <span className="font-bold text-slate-900">
                      {formatCurrency(valores.estoqueFinal)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Faturamento</span>
                    <span className="font-bold text-slate-900">
                      {formatCurrency(valores.faturamentoTotal)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-slate-200">
                    <span className="text-slate-500 block">CMV Apurado</span>
                    <span className="font-bold text-slate-900">
                      {formatCurrency(resultado.cmvGlobal)} ({formatPercent(resultado.cmvPercentual)})
                    </span>
                  </div>
                  <div className="pt-2 border-t border-slate-200">
                    <span className="text-slate-500 block">Margem</span>
                    <span className="font-bold text-emerald-700">
                      {formatCurrency(resultado.margemContribuicao)}
                    </span>
                  </div>
                </div>

                {valores.faturamentoTotal <= 0 && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      O faturamento está zerado. Você ainda pode fechar o período, mas o CMV% ficará em 0%.
                    </span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Responsável pelo fechamento
                  </label>
                  <input
                    type="text"
                    required
                    value={responsavelFechamento}
                    onChange={(e) => setResponsavelFechamento(e.target.value)}
                    placeholder="Nome do responsável"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Observações (opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={observacoesFechamento}
                    onChange={(e) => setObservacoesFechamento(e.target.value)}
                    placeholder="Ex: Fechamento mensal conferido com notas fiscais..."
                    className="w-full p-2.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/15 resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    disabled={salvandoFechamento}
                    onClick={() => setModalFechamentoAberto(false)}
                    className="h-9 px-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={salvandoFechamento}
                    className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    {salvandoFechamento ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Gravando...</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Confirmar Fechamento</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
