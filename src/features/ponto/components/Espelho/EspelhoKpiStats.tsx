'use client';

import {
  CalendarCheck2,
  Clock,
  Coffee,
  FileClock,
  UserCheck,
} from 'lucide-react';
import { formatSecondsToHoursMinutes } from '../../utils/pontoFormatters';
import type { EspelhoMensalData } from '../../types';

interface EspelhoKpiStatsProps {
  espelho: EspelhoMensalData;
  diasUteisPassados: number;
  ajustesPendentesCount: number;
  onClickAjustes: () => void;
}

export function EspelhoKpiStats({
  espelho,
  diasUteisPassados,
  ajustesPendentesCount,
  onClickAjustes,
}: EspelhoKpiStatsProps) {
  const { colaborador, totais } = espelho;

  const mediaSegundosDia =
    totais.dias_trabalhados > 0
      ? Math.round(totais.segundos_trabalhados / totais.dias_trabalhados)
      : 0;
  const mediaDiariaFmt = formatSecondsToHoursMinutes(mediaSegundosDia);

  const initials =
    colaborador.avatar ||
    colaborador.nome
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0]?.toUpperCase())
      .join('');

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 items-stretch">
      {/* Card 1: Colaborador */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-xs flex flex-col justify-between space-y-2 hover:shadow-md transition-shadow min-h-[112px] sm:min-h-[126px]">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 truncate">
            Colaborador
          </span>
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl bg-slate-900 text-white font-black text-[11px] flex items-center justify-center shrink-0 shadow-xs">
            {initials || <UserCheck className="w-4 h-4" />}
          </div>
        </div>

        <div className="min-w-0">
          <p
            className="text-sm sm:text-base font-black text-slate-900 truncate leading-snug"
            title={colaborador.nome}
          >
            {colaborador.nome}
          </p>
          <p className="text-[10px] sm:text-[11px] font-medium text-slate-500 mt-0.5 truncate">
            <span className="font-bold text-slate-700">
              {colaborador.departamento_nome || 'Geral'}
            </span>
            {colaborador.cargo ? ` • ${colaborador.cargo}` : ''}
          </p>
        </div>
      </div>

      {/* Card 2: Presença / Dias Trabalhados */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-xs flex flex-col justify-between space-y-2 hover:shadow-md transition-shadow min-h-[112px] sm:min-h-[126px]">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 truncate">
            Presença no Mês
          </span>
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl border flex items-center justify-center bg-blue-50 text-blue-600 border-blue-200 shrink-0">
            <CalendarCheck2 className="w-4 h-4" />
          </div>
        </div>

        <div>
          <div className="flex items-baseline gap-1.5">
            <p className="text-xl sm:text-2xl font-black text-slate-900 font-mono tracking-tight tabular-nums">
              {totais.dias_trabalhados}
            </p>
            <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase">
              {totais.dias_trabalhados === 1 ? 'dia' : 'dias'}
            </span>
          </div>
          <p className="text-[10px] sm:text-[11px] font-medium text-slate-500 mt-0.5 truncate">
            <span className="font-bold text-slate-700">
              {totais.total_batidas}
            </span>{' '}
            batidas • {diasUteisPassados} dias úteis decorridos
          </p>
        </div>
      </div>

      {/* Card 3: Total Trabalhado */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-xs flex flex-col justify-between space-y-2 hover:shadow-md transition-shadow min-h-[112px] sm:min-h-[126px]">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-600 truncate">
            Total Trabalhado
          </span>
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl border flex items-center justify-center bg-emerald-50 text-emerald-600 border-emerald-200 shrink-0">
            <Clock className="w-4 h-4" />
          </div>
        </div>

        <div>
          <p className="text-xl sm:text-2xl font-black text-emerald-700 font-mono tracking-tight tabular-nums">
            {totais.horas_trabalhadas_fmt}
          </p>
          <p className="text-[10px] sm:text-[11px] font-medium text-slate-500 mt-0.5 truncate">
            {totais.dias_trabalhados > 0 ? (
              <>
                Média de{' '}
                <span className="font-bold text-slate-700">
                  {mediaDiariaFmt}
                </span>{' '}
                por dia ativo
              </>
            ) : (
              'Nenhuma jornada registrada no mês'
            )}
          </p>
        </div>
      </div>

      {/* Card 4: Intervalos & Ajustes */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-xs flex flex-col justify-between space-y-2 hover:shadow-md transition-shadow min-h-[112px] sm:min-h-[126px]">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-amber-600 truncate">
            Total Intervalos
          </span>
          <div
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl border flex items-center justify-center shrink-0 ${
              ajustesPendentesCount > 0
                ? 'bg-amber-100 text-amber-700 border-amber-300'
                : 'bg-amber-50 text-amber-600 border-amber-200'
            }`}
          >
            {ajustesPendentesCount > 0 ? (
              <FileClock className="w-4 h-4 animate-pulse" />
            ) : (
              <Coffee className="w-4 h-4" />
            )}
          </div>
        </div>

        <div>
          <p className="text-xl sm:text-2xl font-black text-amber-700 font-mono tracking-tight tabular-nums">
            {totais.intervalo_fmt}
          </p>
          {ajustesPendentesCount > 0 ? (
            <button
              type="button"
              onClick={onClickAjustes}
              className="mt-0.5 inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-black text-amber-700 hover:text-amber-900 underline underline-offset-2 cursor-pointer truncate max-w-full"
            >
              <span>
                {ajustesPendentesCount}{' '}
                {ajustesPendentesCount === 1
                  ? 'ajuste aguardando análise'
                  : 'ajustes aguardando análise'}
              </span>
            </button>
          ) : (
            <p className="text-[10px] sm:text-[11px] font-medium text-slate-500 mt-0.5 truncate">
              Nenhum ajuste pendente no período
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
