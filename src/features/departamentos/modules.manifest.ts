import type { ModuloManifestItem } from './types';

/**
 * Manifesto oficial de módulos prontos e ativos no sistema:
 * - Painel Principal (`/dashboard`)
 * - Estoque (`/estoque`)
 * - Departamentos (`/departamentos`)
 *
 * O departamento Administrativo (`ADM-01`) tem acesso a todos os 3 módulos.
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
    departamentosCodigos: ['ADM-01', 'EST-01', 'DEP-01'],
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
  },
];
