import type {
  ModuloManifestItem,
  ModuloPaginaItem,
  PaginaAcaoCode,
  PaginaPermissaoConfig,
  PermissoesPorPaginaMap,
} from './types';

/**
 * Manifesto oficial de módulos prontos e ativos no sistema, suas páginas internas,
 * ações suportadas (Visualizar, Adicionar, Editar, Excluir + Extras) e endpoints vinculados.
 */
export const SYSTEM_MODULES_MANIFEST: ModuloManifestItem[] = [
  {
    slug: 'dashboard',
    nome: 'Painel Principal',
    descricao: 'Hub Central com avisos, eventos, benefícios e atalhos da operação',
    rota: '/dashboard',
    icone: 'LayoutDashboard',
    status: 'ativo',
    ordem: 1,
    departamentosCodigos: ['ADM-01', 'EST-01', 'DEP-01', 'COZ-01'],
    subpaginas: [
      {
        slug: 'dashboard:atalhos',
        moduloSlug: 'dashboard',
        nome: 'Módulos & Atalhos Rápidos',
        descricao: 'Cards de navegação rápida para os módulos liberados no Hub Central',
        icone: 'LayoutGrid',
        acoesSuportadas: ['view'],
        extrasSuportados: [],
        endpoints: [],
      },
      {
        slug: 'dashboard:avisos',
        moduloSlug: 'dashboard',
        nome: 'Mural de Avisos & Comunicados',
        descricao: 'Comunicados internos, alertas operacionais e recados da gestão',
        icone: 'Megaphone',
        acoesSuportadas: ['view'],
        extrasSuportados: [],
        endpoints: [],
      },
      {
        slug: 'dashboard:eventos',
        moduloSlug: 'dashboard',
        nome: 'Agenda & Eventos',
        descricao: 'Calendário de treinamentos, reuniões e datas importantes',
        icone: 'Calendar',
        acoesSuportadas: ['view'],
        extrasSuportados: [],
        endpoints: [],
      },
      {
        slug: 'dashboard:beneficios',
        moduloSlug: 'dashboard',
        nome: 'Meus Benefícios',
        descricao: 'Consulta de benefícios corporativos e convênios ativos',
        icone: 'Gift',
        acoesSuportadas: ['view'],
        extrasSuportados: [],
        endpoints: [],
      },
    ],
  },
  {
    slug: 'estoque',
    nome: 'Estoque',
    descricao: 'Controle de massas, insumos, balanço, CMV e fornecedores',
    rota: '/estoque',
    icone: 'Package',
    status: 'ativo',
    ordem: 2,
    departamentosCodigos: ['ADM-01', 'EST-01'],
    subpaginas: [
      {
        slug: 'estoque:controle',
        moduloSlug: 'estoque',
        nome: 'Controle de Estoque',
        descricao: 'Gestão de insumos, massas, queijos, molhos, níveis críticos e custos',
        icone: 'Package',
        acoesSuportadas: ['view', 'create', 'edit', 'delete'],
        extrasSuportados: [
          { code: 'import', label: 'Importar Planilha' },
          { code: 'export', label: 'Exportar Dados' },
          { code: 'movimentar', label: 'Movimentar Estoque' },
        ],
        endpoints: [
          { method: 'GET', path: '/api/insumos', acao: 'view', servico: 'estoque' },
          { method: 'GET', path: '/api/insumos/metricas', acao: 'view', servico: 'estoque' },
          { method: 'POST', path: '/api/insumos', acao: 'create', servico: 'estoque' },
          { method: 'PUT', path: '/api/insumos/{id}', acao: 'edit', servico: 'estoque' },
          { method: 'DELETE', path: '/api/insumos/{id}', acao: 'delete', servico: 'estoque' },
          { method: 'POST', path: '/api/insumos/importar', acao: 'import', servico: 'estoque' },
          { method: 'POST', path: '/api/insumos/{id}/movimentacao', acao: 'movimentar', servico: 'estoque' },
        ],
      },
      {
        slug: 'estoque:fornecedores',
        moduloSlug: 'estoque',
        nome: 'Fornecedores',
        descricao: 'Cadastro de fornecedores, contatos comerciais e categorias atendidas',
        icone: 'Truck',
        acoesSuportadas: ['view', 'create', 'edit', 'delete'],
        extrasSuportados: [],
        endpoints: [
          { method: 'GET', path: '/api/fornecedores', acao: 'view', servico: 'estoque' },
          { method: 'POST', path: '/api/fornecedores', acao: 'create', servico: 'estoque' },
          { method: 'PUT', path: '/api/fornecedores/{id}', acao: 'edit', servico: 'estoque' },
          { method: 'DELETE', path: '/api/fornecedores/{id}', acao: 'delete', servico: 'estoque' },
        ],
      },
    ],
  },
  {
    slug: 'departamentos',
    nome: 'Departamentos',
    descricao: 'Setores, centros de custo, gestores e equipes cadastradas',
    rota: '/departamentos',
    icone: 'Building2',
    status: 'ativo',
    ordem: 3,
    departamentosCodigos: ['ADM-01', 'DEP-01'],
    subpaginas: [
      {
        slug: 'departamentos:listagem',
        moduloSlug: 'departamentos',
        nome: 'Visão Geral de Departamentos',
        descricao: 'Listagem em cards dos setores ativos, gestores e equipes',
        icone: 'Building2',
        acoesSuportadas: ['view', 'create', 'edit', 'delete'],
        extrasSuportados: [],
        endpoints: [
          { method: 'GET', path: '/api/departamentos', acao: 'view', servico: 'auth' },
          { method: 'GET', path: '/api/departamentos/stats', acao: 'view', servico: 'auth' },
          { method: 'POST', path: '/api/departamentos', acao: 'create', servico: 'auth' },
          { method: 'PUT', path: '/api/departamentos/{id}', acao: 'edit', servico: 'auth' },
          { method: 'DELETE', path: '/api/departamentos/{id}', acao: 'delete', servico: 'auth' },
        ],
      },
      {
        slug: 'departamentos:colaboradores',
        moduloSlug: 'departamentos',
        nome: 'Colaboradores do Setor',
        descricao: 'Visualização da equipe alocada, cargos, contatos e adição de membros',
        icone: 'Users',
        acoesSuportadas: ['view', 'create', 'edit', 'delete'],
        extrasSuportados: [],
        endpoints: [
          { method: 'GET', path: '/api/departamentos/{id}', acao: 'view', servico: 'auth' },
          { method: 'POST', path: '/api/colaboradores', acao: 'create', servico: 'auth' },
          { method: 'PUT', path: '/api/colaboradores/{id}', acao: 'edit', servico: 'auth' },
          { method: 'DELETE', path: '/api/colaboradores/{id}', acao: 'delete', servico: 'auth' },
          { method: 'PUT', path: '/api/colaboradores/{id}/permissoes', acao: 'edit', servico: 'auth' },
        ],
      },
      {
        slug: 'departamentos:modulos',
        moduloSlug: 'departamentos',
        nome: 'Módulos do Sistema',
        descricao: 'Gerenciamento de quais módulos do sistema pertencem ao departamento',
        icone: 'Boxes',
        acoesSuportadas: ['view', 'edit'],
        extrasSuportados: [
          { code: 'sync', label: 'Sincronizar Catálogo' },
        ],
        endpoints: [
          { method: 'GET', path: '/api/modulos', acao: 'view', servico: 'auth' },
          { method: 'PUT', path: '/api/departamentos/{id}/modulos', acao: 'edit', servico: 'auth' },
          { method: 'POST', path: '/api/modulos/sync', acao: 'sync', servico: 'auth' },
        ],
      },
    ],
  },
  {
    slug: 'ponto',
    nome: 'Batida de Ponto',
    descricao: 'Controle de jornada, batida web, totem CPF/QR Code e espelho da equipe',
    rota: '/ponto',
    icone: 'Fingerprint',
    status: 'ativo',
    ordem: 4,
    departamentosCodigos: ['ADM-01', 'EST-01', 'DEP-01', 'COZ-01'],
    subpaginas: [
      {
        slug: 'ponto:registrar',
        moduloSlug: 'ponto',
        nome: 'Bater Meu Ponto',
        descricao: 'Relógio em tempo real, registro rápido de jornada e consulta do próprio CPF/QR Code',
        icone: 'Fingerprint',
        acoesSuportadas: ['view', 'create'],
        extrasSuportados: [],
        endpoints: [
          { method: 'GET', path: '/api/ponto/meu-hoje', acao: 'view', servico: 'ponto' },
          { method: 'POST', path: '/api/ponto/batidas', acao: 'create', servico: 'ponto' },
        ],
      },
      {
        slug: 'ponto:meu-espelho',
        moduloSlug: 'ponto',
        nome: 'Meu Espelho & Ajustes',
        descricao: 'Consulta do histórico mensal próprio de batidas e abertura de solicitação de ajuste',
        icone: 'CalendarClock',
        acoesSuportadas: ['view', 'create'],
        extrasSuportados: [{ code: 'export', label: 'Exportar Espelho CSV' }],
        endpoints: [
          { method: 'GET', path: '/api/ponto/meu-espelho', acao: 'view', servico: 'ponto' },
          { method: 'POST', path: '/api/ponto/meus-ajustes', acao: 'create', servico: 'ponto' },
        ],
      },
      {
        slug: 'ponto:espelho-equipe',
        moduloSlug: 'ponto',
        nome: 'Espelho de Ponto Geral (ADM)',
        descricao: 'Consulta mensal por funcionário, edição administrativa de batidas e exportação CSV',
        icone: 'FileSpreadsheet',
        acoesSuportadas: ['view', 'create', 'edit', 'delete'],
        extrasSuportados: [{ code: 'export', label: 'Exportar Espelho CSV' }],
        endpoints: [
          { method: 'GET', path: '/api/ponto/espelho', acao: 'view', servico: 'ponto' },
          { method: 'GET', path: '/api/ponto/funcionarios', acao: 'view', servico: 'ponto' },
          { method: 'POST', path: '/api/ponto/admin/batidas', acao: 'create', servico: 'ponto' },
          { method: 'PUT', path: '/api/ponto/admin/batidas/{id}', acao: 'edit', servico: 'ponto' },
          { method: 'DELETE', path: '/api/ponto/admin/batidas/{id}', acao: 'delete', servico: 'ponto' },
        ],
      },
      {
        slug: 'ponto:ajustes',
        moduloSlug: 'ponto',
        nome: 'Aprovação de Ajustes (ADM)',
        descricao: 'Fila de análise, aprovação e recusa de ajustes de ponto pelo Departamento Administrativo',
        icone: 'CheckCircle2',
        acoesSuportadas: ['view', 'edit'],
        extrasSuportados: [{ code: 'approve', label: 'Aprovar / Recusar Ajuste' }],
        endpoints: [
          { method: 'GET', path: '/api/ponto/ajustes', acao: 'view', servico: 'ponto' },
          { method: 'PATCH', path: '/api/ponto/ajustes/{id}', acao: 'approve', servico: 'ponto' },
        ],
      },
      {
        slug: 'ponto:credenciais',
        moduloSlug: 'ponto',
        nome: 'Totem CPF & QR Code (ADM)',
        descricao: 'Gestão de acesso via CPF, emissão de crachás QR Code e acesso ao Totem da Loja',
        icone: 'QrCode',
        acoesSuportadas: ['view', 'edit'],
        extrasSuportados: [
          { code: 'regenerate_pin', label: 'Definir / Alterar CPF' },
          { code: 'regenerate_qr', label: 'Regenerar QR Code' },
        ],
        endpoints: [
          { method: 'PUT', path: '/api/ponto/credenciais/{id}/cpf', acao: 'regenerate_pin', servico: 'ponto' },
          { method: 'POST', path: '/api/ponto/credenciais/{id}/regenerar-qr', acao: 'regenerate_qr', servico: 'ponto' },
        ],
      },
    ],
  },
  {
    slug: 'relatorios',
    nome: 'Relatórios',
    descricao: 'Indicadores gerenciais, apuração de CMV e presença da equipe',
    rota: '/relatorios',
    icone: 'BarChart3',
    status: 'ativo',
    ordem: 5,
    departamentosCodigos: ['ADM-01'],
    subpaginas: [
      {
        slug: 'relatorios:cmv',
        moduloSlug: 'relatorios',
        nome: 'Apuração de CMV',
        descricao:
          'Cálculo de CMV Global, DRE operacional, apuração consolidada do período e margem de contribuição',
        icone: 'BarChart3',
        acoesSuportadas: ['view'],
        extrasSuportados: [
          { code: 'close', label: 'Fechar CMV' },
          { code: 'export', label: 'Exportar Relatório' },
        ],
        endpoints: [
          { method: 'GET', path: '/api/cmv/apuracao', acao: 'view', servico: 'estoque' },
          { method: 'GET', path: '/api/cmv/historico', acao: 'view', servico: 'estoque' },
          { method: 'POST', path: '/api/cmv/fechamento', acao: 'close', servico: 'estoque' },
        ],
      },
      {
        slug: 'relatorios:cmv-historico',
        moduloSlug: 'relatorios',
        nome: 'Histórico de Fechamentos de CMV',
        descricao:
          'Evolução do CMV% ao longo dos fechamentos oficiais, gráfico de tendência e comparação com a meta',
        icone: 'History',
        acoesSuportadas: ['view'],
        extrasSuportados: [{ code: 'export', label: 'Exportar Relatório' }],
        endpoints: [
          { method: 'GET', path: '/api/cmv/historico', acao: 'view', servico: 'estoque' },
        ],
      },
      {
        slug: 'relatorios:estoque-valorizado',
        moduloSlug: 'relatorios',
        nome: 'Posição de Estoque Valorizado',
        descricao:
          'Valor total em R$ por insumo e categoria, classificação Curva ABC e alertas de itens críticos ou zerados',
        icone: 'TrendingUp',
        acoesSuportadas: ['view'],
        extrasSuportados: [{ code: 'export', label: 'Exportar Relatório' }],
        endpoints: [
          { method: 'GET', path: '/api/insumos', acao: 'view', servico: 'estoque' },
        ],
      },
      {
        slug: 'relatorios:movimentacoes',
        moduloSlug: 'relatorios',
        nome: 'Movimentações de Estoque',
        descricao:
          'Histórico de entradas e saídas por período, saldo anterior/novo, motivos e responsável pelo registro',
        icone: 'ArrowLeftRight',
        acoesSuportadas: ['view'],
        extrasSuportados: [{ code: 'export', label: 'Exportar Relatório' }],
        endpoints: [
          { method: 'GET', path: '/api/insumos/movimentacoes', acao: 'view', servico: 'estoque' },
        ],
      },
      {
        slug: 'relatorios:presenca',
        moduloSlug: 'relatorios',
        nome: 'Presença da Equipe',
        descricao:
          'Acompanhamento diário de presenças, ausências, status de jornada e horários batidos pela equipe',
        icone: 'Users',
        acoesSuportadas: ['view'],
        extrasSuportados: [{ code: 'export', label: 'Exportar Relatório' }],
        endpoints: [
          { method: 'GET', path: '/api/ponto/equipe', acao: 'view', servico: 'ponto' },
        ],
      },
      {
        slug: 'relatorios:producao-ranking',
        moduloSlug: 'relatorios',
        nome: 'Produção & Ranking de Montadores',
        descricao:
          'Ranking de montadores por comandas, pizzas equivalentes, pontos de produção e mix de produtos especiais',
        icone: 'Award',
        acoesSuportadas: ['view'],
        extrasSuportados: [{ code: 'export', label: 'Exportar Relatório' }],
        endpoints: [
          { method: 'GET', path: '/api/producao/relatorios/ranking', acao: 'view', servico: 'producao' },
        ],
      },
    ],
  },
  {
    slug: 'producao',
    nome: 'Produção (Cozinha)',
    descricao: 'Registro de comandas, acompanhamento de forno, produtos especiais e ranking da cozinha',
    rota: '/producao',
    icone: 'ChefHat',
    status: 'ativo',
    ordem: 6,
    departamentosCodigos: ['ADM-01', 'COZ-01'],
    subpaginas: [
      {
        slug: 'producao:operacao',
        moduloSlug: 'producao',
        nome: 'Operação da Cozinha',
        descricao: 'Registro rápido de comandas, controle de forno, troca de montador e registro de erros',
        icone: 'Flame',
        acoesSuportadas: ['view', 'create', 'edit', 'delete'],
        extrasSuportados: [
          { code: 'avancar_status', label: 'Avançar Etapa da Comanda' },
          { code: 'registrar_erro', label: 'Registrar Erro na Comanda' },
          { code: 'encerrar_turno', label: 'Encerrar Cozinha' },
        ],
        endpoints: [
          { method: 'GET', path: '/api/producao/comandas', acao: 'view', servico: 'producao' },
          { method: 'POST', path: '/api/producao/comandas', acao: 'create', servico: 'producao' },
          { method: 'PATCH', path: '/api/producao/comandas/{id}', acao: 'edit', servico: 'producao' },
          { method: 'PATCH', path: '/api/producao/comandas/{id}/status', acao: 'avancar_status', servico: 'producao' },
          { method: 'POST', path: '/api/producao/comandas/{id}/erros', acao: 'registrar_erro', servico: 'producao' },
          { method: 'POST', path: '/api/producao/turno/encerrar', acao: 'encerrar_turno', servico: 'producao' },
        ],
      },
    ],
  },
];

/**
 * Retorna a lista de subpáginas definidas no manifesto para um determinado módulo (slug).
 */
export function getSubpaginasByModuloSlug(moduloSlug: string): ModuloPaginaItem[] {
  const found = SYSTEM_MODULES_MANIFEST.find(
    (m) => m.slug.toLowerCase() === moduloSlug.toLowerCase()
  );
  return found?.subpaginas ?? [];
}

/**
 * Retorna todas as subpáginas de todos os módulos ativos.
 */
export function getAllSubpaginas(): ModuloPaginaItem[] {
  return SYSTEM_MODULES_MANIFEST.flatMap((m) => m.subpaginas ?? []);
}

/**
 * Aplica um preset ('none' | 'leitura' | 'operar' | 'total') a uma página específica,
 * respeitando apenas as ações e extras que a página suporta.
 */
export function applyPresetToPagina(
  pagina: ModuloPaginaItem,
  preset: 'none' | 'leitura' | 'operar' | 'total'
): PaginaPermissaoConfig {
  const acoes = pagina.acoesSuportadas ?? ['view'];
  const extras = (pagina.extrasSuportados ?? []).map((e) => e.code);

  if (preset === 'none') {
    return { view: false, create: false, edit: false, delete: false, extras: [] };
  }

  if (preset === 'leitura') {
    return {
      view: acoes.includes('view'),
      create: false,
      edit: false,
      delete: false,
      extras: extras.filter((c) => c === 'export' || c === 'etiqueta'),
    };
  }

  if (preset === 'operar') {
    return {
      view: acoes.includes('view'),
      create: acoes.includes('create'),
      edit: acoes.includes('edit'),
      delete: false, // Excluir desligado por padrão no modo Operar/Coordenador
      extras,
    };
  }

  // 'total'
  return {
    view: acoes.includes('view'),
    create: acoes.includes('create'),
    edit: acoes.includes('edit'),
    delete: acoes.includes('delete'),
    extras,
  };
}

/**
 * Gera o mapa padrão de permissões por página com base no perfil (role) e nas páginas do departamento.
 */
export function buildDefaultPermissoesForRole(
  role: string,
  paginas: ModuloPaginaItem[],
  depCodigo?: string
): PermissoesPorPaginaMap {
  const isAdmDep = (depCodigo || '').toUpperCase() === 'ADM-01';
  const normRole = (role || 'operador').toLowerCase();
  const map: PermissoesPorPaginaMap = {};

  const adminOnlyPontoSlugs = [
    'ponto:espelho-equipe',
    'ponto:ajustes',
    'ponto:credenciais',
  ];

  for (const pag of paginas) {
    if (adminOnlyPontoSlugs.includes(pag.slug) && normRole !== 'admin' && !isAdmDep) {
      map[pag.slug] = applyPresetToPagina(pag, 'none');
      continue;
    }

    if (pag.slug === 'ponto:registrar' || pag.slug === 'ponto:meu-espelho') {
      map[pag.slug] = applyPresetToPagina(pag, 'operar');
      continue;
    }

    if (normRole === 'admin' || (isAdmDep && normRole === 'admin')) {
      map[pag.slug] = applyPresetToPagina(pag, 'total');
    } else if (normRole === 'coordenador') {
      map[pag.slug] = applyPresetToPagina(pag, 'operar');
    } else {
      // Operador: leitura nas páginas operacionais; CMV e Gestão de Módulos ocultos por padrão
      if (
        pag.slug === 'relatorios:cmv' ||
        pag.slug === 'relatorios:cmv-historico' ||
        pag.slug === 'departamentos:modulos'
      ) {
        map[pag.slug] = applyPresetToPagina(pag, 'none');
      } else {
        map[pag.slug] = applyPresetToPagina(pag, 'leitura');
      }
    }
  }

  return map;
}

/**
 * Garante a regra de consistência ao alternar uma ação na página:
 * - Se ligar create, edit, delete ou qualquer extra -> liga `view` automaticamente.
 * - Se desligar `view` -> desliga `create`, `edit`, `delete` e limpa `extras`.
 */
export function toggleAcaoInPermissao(
  current: PaginaPermissaoConfig | undefined,
  pagina: ModuloPaginaItem,
  acao: PaginaAcaoCode
): PaginaPermissaoConfig {
  const base: PaginaPermissaoConfig = current
    ? { ...current, extras: [...(current.extras ?? [])] }
    : { view: false, create: false, edit: false, delete: false, extras: [] };

  const suportadas = pagina.acoesSuportadas ?? ['view'];
  if (!suportadas.includes(acao)) {
    return base;
  }

  const nextValue = !base[acao];
  base[acao] = nextValue;

  if (acao === 'view' && !nextValue) {
    base.create = false;
    base.edit = false;
    base.delete = false;
    base.extras = [];
  } else if (acao !== 'view' && nextValue) {
    base.view = true;
  }

  return base;
}

/**
 * Alterna uma ação extra (ex: 'import', 'finalize', 'close') garantindo que `view` fique ativo.
 */
export function toggleExtraInPermissao(
  current: PaginaPermissaoConfig | undefined,
  extraCode: string
): PaginaPermissaoConfig {
  const base: PaginaPermissaoConfig = current
    ? { ...current, extras: [...(current.extras ?? [])] }
    : { view: false, create: false, edit: false, delete: false, extras: [] };

  const exists = base.extras.includes(extraCode);
  if (exists) {
    base.extras = base.extras.filter((c) => c !== extraCode);
  } else {
    base.extras.push(extraCode);
    base.view = true;
  }

  return base;
}
