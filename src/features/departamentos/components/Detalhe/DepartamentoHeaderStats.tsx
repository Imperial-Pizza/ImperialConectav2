'use client';

import {
  Boxes,
  Hash,
  Mail,
  UserCheck,
  Users,
} from 'lucide-react';
import type { DepartamentoDetalhe } from '../../types';

interface DepartamentoHeaderStatsProps {
  departamento: DepartamentoDetalhe;
}

export function DepartamentoHeaderStats({ departamento }: DepartamentoHeaderStatsProps) {
  const colaboradoresCount = departamento.pessoas?.length ?? departamento.colaboradoresCount ?? 0;
  const modulosCount = departamento.modulos?.length ?? 0;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 items-stretch">
      {/* Card 1: Gestor Responsável */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-xs flex flex-col justify-between space-y-2 hover:shadow-md transition-shadow min-h-[110px] sm:min-h-[128px] h-full">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 truncate">
            Gestor Responsável
          </span>
          <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl border flex items-center justify-center bg-red-50 text-red-600 border-red-200 shrink-0">
            <UserCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
        </div>
        <div>
          <p
            className="text-sm sm:text-lg font-black text-slate-900 tracking-tight truncate"
            title={departamento.gestor}
          >
            {departamento.gestor || 'Não definido'}
          </p>
          <p
            className="text-[10px] sm:text-[11px] font-medium text-blue-600 mt-0.5 truncate flex items-center gap-1"
            title={departamento.email}
          >
            <Mail className="w-3 h-3 shrink-0" />
            <span className="truncate">{departamento.email || 'Sem e-mail do setor'}</span>
          </p>
        </div>
      </div>

      {/* Card 2: Centro de Custo */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-xs flex flex-col justify-between space-y-2 hover:shadow-md transition-shadow min-h-[110px] sm:min-h-[128px] h-full">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 truncate">
            Centro de Custo
          </span>
          <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl border flex items-center justify-center bg-amber-50 text-amber-600 border-amber-200 shrink-0">
            <Hash className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
        </div>
        <div>
          <p
            className="text-sm sm:text-lg font-black text-slate-900 font-mono tracking-tight truncate"
            title={departamento.centroCusto}
          >
            {departamento.centroCusto || 'N/A'}
          </p>
          <p className="text-[10px] sm:text-[11px] font-medium text-slate-500 mt-0.5 truncate">
            Código: <strong className="font-mono text-slate-700">{departamento.codigo}</strong>
          </p>
        </div>
      </div>

      {/* Card 3: Colaboradores Vinculados */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-xs flex flex-col justify-between space-y-2 hover:shadow-md transition-shadow min-h-[110px] sm:min-h-[128px] h-full">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 truncate">
            Colaboradores
          </span>
          <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl border flex items-center justify-center bg-emerald-50 text-emerald-600 border-emerald-200 shrink-0">
            <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
        </div>
        <div>
          <p className="text-lg sm:text-2xl font-black text-slate-900 font-mono tracking-tight">
            {colaboradoresCount}{' '}
            <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase">
              {colaboradoresCount === 1 ? 'membro' : 'membros'}
            </span>
          </p>
          <p className="text-[10px] sm:text-[11px] font-medium text-slate-500 mt-0.5 truncate">
            Equipe vinculada ao setor
          </p>
        </div>
      </div>

      {/* Card 4: Módulos do Sistema */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-xs flex flex-col justify-between space-y-2 hover:shadow-md transition-shadow min-h-[110px] sm:min-h-[128px] h-full">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 truncate">
            Módulos Ativos
          </span>
          <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl border flex items-center justify-center bg-indigo-50 text-indigo-600 border-indigo-200 shrink-0">
            <Boxes className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
        </div>
        <div>
          <p className="text-lg sm:text-2xl font-black text-indigo-600 font-mono tracking-tight">
            {modulosCount}{' '}
            <span className="text-[10px] sm:text-xs font-bold text-indigo-400 uppercase">
              {modulosCount === 1 ? 'módulo' : 'módulos'}
            </span>
          </p>
          <p className="text-[10px] sm:text-[11px] font-medium text-slate-500 mt-0.5 truncate">
            Liberados no banco de dados
          </p>
        </div>
      </div>
    </div>
  );
}
