'use client';

import { useState, useEffect } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Boxes,
  Building2,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  ChefHat,
  ClipboardCheck,
  Code2,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Fingerprint,
  Flame,
  Gift,
  History,
  LayoutDashboard,
  LayoutGrid,
  Megaphone,
  Package,
  Pencil,
  Plus,
  QrCode,
  RotateCcw,
  Scale,
  Sparkles,
  Trash2,
  TrendingUp,
  Truck,
  Users,
} from 'lucide-react';

import {
  applyPresetToPagina,
  toggleAcaoInPermissao,
  toggleExtraInPermissao,
} from '../../modules.manifest';
import type {
  ModuloPaginaItem,
  ModuloSistema,
  PaginaAcaoCode,
  PaginaPermissaoConfig,
  PermissoesPorPaginaMap,
} from '../../types';

interface PermissoesChecklistEditorProps {
  departamentoNome: string;
  departamentoCodigo: string;
  role?: string;
  modulosDoDepartamento: (ModuloSistema & { subpaginas: ModuloPaginaItem[] })[];
  permissoes: PermissoesPorPaginaMap;
  onChange: (next: PermissoesPorPaginaMap) => void;
  onRestoreDefaults: () => void;
}

const ACAO_META: Record<
  PaginaAcaoCode,
  {
    label: string;
    shortLabel: string;
    activeClass: string;
    icon: typeof Eye;
  }
> = {
  view: {
    label: 'Visualizar página',
    shortLabel: 'Ver',
    activeClass:
      'bg-emerald-600 text-white border-emerald-600 shadow-2xs shadow-emerald-600/20',
    icon: Eye,
  },
  create: {
    label: 'Adicionar registros',
    shortLabel: 'Adicionar',
    activeClass:
      'bg-blue-600 text-white border-blue-600 shadow-2xs shadow-blue-600/20',
    icon: Plus,
  },
  edit: {
    label: 'Editar registros',
    shortLabel: 'Editar',
    activeClass:
      'bg-amber-500 text-white border-amber-500 shadow-2xs shadow-amber-500/20',
    icon: Pencil,
  },
  delete: {
    label: 'Excluir registros',
    shortLabel: 'Excluir',
    activeClass:
      'bg-red-600 text-white border-red-600 shadow-2xs shadow-red-600/20',
    icon: Trash2,
  },
};

export function renderModuloOrPaginaIcon(
  icone?: string,
  slug?: string,
  className = 'w-4 h-4'
) {
  const key = `${icone || ''} ${slug || ''}`.toLowerCase();
  if (key.includes('chef') || key.includes('producao')) {
    return <ChefHat className={className} />;
  }
  if (key.includes('flame') || key.includes('operacao')) {
    return <Flame className={className} />;
  }
  if (key.includes('fingerprint') || key.includes('registrar') || key.includes('ponto')) {
    return <Fingerprint className={className} />;
  }
  if (key.includes('calendarclock') || key.includes('meu-espelho')) {
    return <CalendarClock className={className} />;
  }
  if (key.includes('filespreadsheet') || key.includes('espelho-equipe')) {
    return <FileSpreadsheet className={className} />;
  }
  if (key.includes('checkcircle') || key.includes('ajustes')) {
    return <CheckCircle2 className={className} />;
  }
  if (key.includes('qrcode') || key.includes('credenciais')) {
    return <QrCode className={className} />;
  }
  if (key.includes('history') || key.includes('cmv-historico')) {
    return <History className={className} />;
  }
  if (key.includes('trendingup') || key.includes('valorizado')) {
    return <TrendingUp className={className} />;
  }
  if (key.includes('arrowleftright') || key.includes('movimentacoes')) {
    return <ArrowLeftRight className={className} />;
  }
  if (key.includes('scale') || key.includes('pesado')) {
    return <Scale className={className} />;
  }
  if (key.includes('truck') || key.includes('fornecedor')) {
    return <Truck className={className} />;
  }
  if (key.includes('clipboard') || key.includes('balanco')) {
    return <ClipboardCheck className={className} />;
  }
  if (key.includes('barchart') || key.includes('cmv') || key.includes('relatorio')) {
    return <BarChart3 className={className} />;
  }
  if (key.includes('megaphone') || key.includes('aviso')) {
    return <Megaphone className={className} />;
  }
  if (key.includes('calendar') || key.includes('evento')) {
    return <Calendar className={className} />;
  }
  if (key.includes('gift') || key.includes('beneficio')) {
    return <Gift className={className} />;
  }
  if (key.includes('grid') || key.includes('atalho')) {
    return <LayoutGrid className={className} />;
  }
  if (key.includes('users') || key.includes('colaborador')) {
    return <Users className={className} />;
  }
  if (key.includes('dashboard') || key.includes('layout')) {
    return <LayoutDashboard className={className} />;
  }
  if (key.includes('package') || key.includes('estoque')) {
    return <Package className={className} />;
  }
  if (key.includes('building') || key.includes('departamento')) {
    return <Building2 className={className} />;
  }
  return <Boxes className={className} />;
}

export function PermissoesChecklistEditor({
  departamentoNome,
  departamentoCodigo,
  modulosDoDepartamento,
  permissoes,
  onChange,
  onRestoreDefaults,
}: PermissoesChecklistEditorProps) {
  // Seleciona como aba inicial o módulo principal do setor (ex: estoque em EST-01, departamentos em DEP-01) ou o primeiro
  const [activeModuloSlug, setActiveModuloSlug] = useState<string>(() => {
    const cod = (departamentoCodigo || '').toUpperCase();
    if (
      cod === 'EST-01' &&
      modulosDoDepartamento.some((m) => m.slug === 'estoque')
    ) {
      return 'estoque';
    }
    if (
      cod === 'DEP-01' &&
      modulosDoDepartamento.some((m) => m.slug === 'departamentos')
    ) {
      return 'departamentos';
    }
    if (
      cod === 'COZ-01' &&
      modulosDoDepartamento.some((m) => m.slug === 'producao')
    ) {
      return 'producao';
    }
    return modulosDoDepartamento[0]?.slug ?? 'dashboard';
  });

  const [showEndpointsFor, setShowEndpointsFor] = useState<string[]>([]);

  useEffect(() => {
    if (
      modulosDoDepartamento.length > 0 &&
      !modulosDoDepartamento.some((m) => m.slug === activeModuloSlug)
    ) {
      setActiveModuloSlug(modulosDoDepartamento[0].slug);
    }
  }, [modulosDoDepartamento, activeModuloSlug]);

  const todasPaginas = modulosDoDepartamento.flatMap((m) => m.subpaginas);
  const totalPaginasVisiveis = todasPaginas.filter(
    (p) => permissoes[p.slug]?.view
  ).length;

  const activeModulo =
    modulosDoDepartamento.find((m) => m.slug === activeModuloSlug) ??
    modulosDoDepartamento[0];

  const toggleShowEndpoints = (paginaSlug: string) => {
    setShowEndpointsFor((prev) =>
      prev.includes(paginaSlug)
        ? prev.filter((s) => s !== paginaSlug)
        : [...prev, paginaSlug]
    );
  };

  const handleToggleAcao = (pagina: ModuloPaginaItem, acao: PaginaAcaoCode) => {
    const current = permissoes[pagina.slug];
    const nextCfg = toggleAcaoInPermissao(current, pagina, acao);
    onChange({
      ...permissoes,
      [pagina.slug]: nextCfg,
    });
  };

  const handleToggleExtra = (pagina: ModuloPaginaItem, extraCode: string) => {
    const current = permissoes[pagina.slug];
    const nextCfg = toggleExtraInPermissao(current, extraCode);
    onChange({
      ...permissoes,
      [pagina.slug]: nextCfg,
    });
  };

  const handleApplyPresetToModulo = (
    subpaginas: ModuloPaginaItem[],
    preset: 'none' | 'leitura' | 'operar' | 'total'
  ) => {
    const updated = { ...permissoes };
    for (const pag of subpaginas) {
      updated[pag.slug] = applyPresetToPagina(pag, preset);
    }
    onChange(updated);
  };

  if (!activeModulo) return null;

  const activeSubpaginas = activeModulo.subpaginas;
  const activeVisibleCount = activeSubpaginas.filter(
    (p) => permissoes[p.slug]?.view
  ).length;

  return (
    <div className="space-y-3.5">
      {/* Barra Superior: Resumo Geral + Botão Restaurar Padrão */}
      <div className="flex items-center justify-between gap-2 flex-wrap bg-slate-50 border border-slate-200/80 rounded-2xl px-4 py-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="px-2.5 py-1 rounded-xl text-xs font-black bg-white text-slate-800 border border-slate-200/90 shadow-2xs">
            {totalPaginasVisiveis} de {todasPaginas.length} páginas liberadas
          </span>
          <span className="text-xs text-slate-500 font-medium">
            Setor <strong className="text-slate-700">{departamentoNome} ({departamentoCodigo})</strong>
          </span>
        </div>

        <button
          type="button"
          onClick={onRestoreDefaults}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200/90 transition-colors cursor-pointer shadow-2xs"
          title="Restaurar configuração padrão do perfil selecionado"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Restaurar Padrão</span>
        </button>
      </div>

      {/* Navegação em Abas por Módulo (Evita poluição visual e rolagem longa) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {modulosDoDepartamento.map((mod) => {
          const isSelectedTab = mod.slug === activeModulo.slug;
          const visCount = mod.subpaginas.filter(
            (p) => permissoes[p.slug]?.view
          ).length;
          const totCount = mod.subpaginas.length;

          return (
            <button
              key={mod.slug}
              type="button"
              onClick={() => setActiveModuloSlug(mod.slug)}
              className={`flex items-center justify-between gap-2.5 p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                isSelectedTab
                  ? 'bg-slate-900 text-white border-slate-900 shadow-md shadow-slate-900/10'
                  : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200/90'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    isSelectedTab
                      ? 'bg-white/15 text-white'
                      : visCount > 0
                      ? 'bg-red-50 text-red-600 border border-red-100'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {renderModuloOrPaginaIcon(mod.icone, mod.slug, 'w-4 h-4')}
                </div>
                <div className="min-w-0">
                  <p
                    className={`text-xs font-black truncate ${
                      isSelectedTab ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {mod.nome}
                  </p>
                  <p
                    className={`text-[10px] font-mono truncate ${
                      isSelectedTab ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {mod.rota}
                  </p>
                </div>
              </div>

              <span
                className={`px-2 py-0.5 rounded-lg text-[10px] font-black shrink-0 ${
                  isSelectedTab
                    ? 'bg-white/20 text-white'
                    : visCount === totCount
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : visCount > 0
                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {visCount}/{totCount}
              </span>
            </button>
          );
        })}
      </div>

      {/* Painel do Módulo Selecionado */}
      <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs">
        {/* Cabeçalho do Módulo Ativo + Ações Rápidas em Lote */}
        <div className="px-4 py-3 bg-slate-50/80 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black text-slate-800">
              Telas de {activeModulo.nome}
            </span>
            <span className="text-[11px] font-semibold text-slate-500">
              ({activeVisibleCount} de {activeSubpaginas.length} visíveis)
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
              Marcar módulo:
            </span>
            <button
              type="button"
              onClick={() =>
                handleApplyPresetToModulo(activeSubpaginas, 'leitura')
              }
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white hover:bg-emerald-50 text-emerald-700 border border-slate-200 hover:border-emerald-200 transition-colors cursor-pointer"
            >
              Só Ver
            </button>
            <button
              type="button"
              onClick={() =>
                handleApplyPresetToModulo(activeSubpaginas, 'operar')
              }
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white hover:bg-blue-50 text-blue-700 border border-slate-200 hover:border-blue-200 transition-colors cursor-pointer"
            >
              Ver + Add + Editar
            </button>
            <button
              type="button"
              onClick={() =>
                handleApplyPresetToModulo(activeSubpaginas, 'total')
              }
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white hover:bg-red-50 text-red-700 border border-slate-200 hover:border-red-200 transition-colors cursor-pointer"
            >
              Total
            </button>
            <button
              type="button"
              onClick={() =>
                handleApplyPresetToModulo(activeSubpaginas, 'none')
              }
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white hover:bg-slate-100 text-slate-500 border border-slate-200 transition-colors cursor-pointer"
            >
              Ocultar
            </button>
          </div>
        </div>

        {/* Lista de Páginas do Módulo Ativo */}
        <div className="divide-y divide-slate-100">
          {activeSubpaginas.map((pagina) => {
            const cfg: PaginaPermissaoConfig = permissoes[pagina.slug] ?? {
              view: false,
              create: false,
              edit: false,
              delete: false,
              extras: [],
            };
            const vaiVer = cfg.view;
            const acoesSuportadas = pagina.acoesSuportadas ?? ['view'];
            const extrasSuportados = pagina.extrasSuportados ?? [];
            const endpoints = pagina.endpoints ?? [];
            const isEndpointsOpen = showEndpointsFor.includes(pagina.slug);

            return (
              <div
                key={pagina.slug}
                className={`p-3.5 transition-colors space-y-2.5 ${
                  vaiVer ? 'bg-white' : 'bg-slate-50/60'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {/* Esquerda: Checkbox + Ícone + Nome e Descrição */}
                  <div
                    onClick={() => handleToggleAcao(pagina, 'view')}
                    className="flex items-start gap-3 min-w-0 cursor-pointer select-none"
                  >
                    <button
                      type="button"
                      className={`mt-0.5 w-5 h-5 rounded-lg flex items-center justify-center border transition-all shrink-0 cursor-pointer ${
                        vaiVer
                          ? 'bg-emerald-600 border-emerald-600 text-white shadow-2xs shadow-emerald-600/20'
                          : 'bg-white border-slate-300 text-transparent hover:border-slate-400'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </button>

                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
                        vaiVer
                          ? 'bg-emerald-50 border-emerald-100 text-emerald-700'
                          : 'bg-slate-100 border-slate-200 text-slate-400'
                      }`}
                    >
                      {renderModuloOrPaginaIcon(
                        pagina.icone,
                        pagina.slug,
                        'w-4 h-4'
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-xs font-black ${
                            vaiVer
                              ? 'text-slate-900'
                              : 'text-slate-400 line-through'
                          }`}
                        >
                          {pagina.nome}
                        </span>
                        {!vaiVer && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-200/70 text-slate-500">
                            <EyeOff className="w-2.5 h-2.5" />
                            Oculta
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                        {pagina.descricao}
                      </p>
                    </div>
                  </div>

                  {/* Direita: Botões de Ação (Ver, Adicionar, Editar, Excluir) */}
                  <div className="flex items-center gap-1.5 flex-wrap shrink-0 pl-8 sm:pl-0">
                    {(
                      ['view', 'create', 'edit', 'delete'] as PaginaAcaoCode[]
                    ).map((acaoCode) => {
                      if (!acoesSuportadas.includes(acaoCode)) {
                        return null;
                      }
                      const meta = ACAO_META[acaoCode];
                      const Icon = meta.icon;
                      const isActive = Boolean(cfg[acaoCode]);

                      return (
                        <button
                          key={acaoCode}
                          type="button"
                          onClick={() => handleToggleAcao(pagina, acaoCode)}
                          title={meta.label}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer select-none ${
                            isActive
                              ? meta.activeClass
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-500 border-slate-200/90'
                          }`}
                        >
                          <Icon className="w-3 h-3 shrink-0" />
                          <span>{meta.shortLabel}</span>
                        </button>
                      );
                    })}

                    {endpoints.length > 0 && (
                      <button
                        type="button"
                        onClick={() => toggleShowEndpoints(pagina.slug)}
                        title="Ver rotas da API vinculadas a esta página"
                        className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[10px] font-mono font-bold border transition-colors cursor-pointer ${
                          isEndpointsOpen
                            ? 'bg-slate-800 text-white border-slate-800'
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        <Code2 className="w-3 h-3" />
                        <span>API</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Ações Especiais da Página (exibidas de forma limpa abaixo quando houver) */}
                {extrasSuportados.length > 0 && vaiVer && (
                  <div className="pl-8 flex items-center gap-1.5 flex-wrap pt-1">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-400 mr-1">
                      <Sparkles className="w-3 h-3 text-purple-500" />
                      Extras:
                    </span>
                    {extrasSuportados.map((extra) => {
                      const isExtraOn = (cfg.extras ?? []).includes(extra.code);
                      return (
                        <button
                          key={extra.code}
                          type="button"
                          onClick={() => handleToggleExtra(pagina, extra.code)}
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                            isExtraOn
                              ? 'bg-purple-50 text-purple-700 border-purple-300'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-400 border-slate-200'
                          }`}
                        >
                          <Check
                            className={`w-2.5 h-2.5 ${
                              isExtraOn ? 'text-purple-600' : 'opacity-30'
                            }`}
                          />
                          <span>{extra.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Preview de Endpoints da API */}
                {isEndpointsOpen && endpoints.length > 0 && (
                  <div className="ml-8 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                    <p className="text-[10px] font-bold text-slate-500">
                      Endpoints protegidos por esta página:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {endpoints.map((ep, idx) => {
                        const isAllowed =
                          ep.acao === 'view'
                            ? cfg.view
                            : ep.acao === 'create'
                            ? cfg.create
                            : ep.acao === 'edit'
                            ? cfg.edit
                            : ep.acao === 'delete'
                            ? cfg.delete
                            : cfg.view && (cfg.extras ?? []).includes(ep.acao);

                        return (
                          <span
                            key={`${ep.method}-${ep.path}-${idx}`}
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-mono border ${
                              isAllowed
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-white text-slate-400 border-slate-200 line-through'
                            }`}
                          >
                            <strong className="font-black">{ep.method}</strong>
                            <span>{ep.path}</span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
