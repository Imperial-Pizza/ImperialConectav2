'use client';

import { useRef } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  RotateCcw,
  Users,
} from 'lucide-react';
import { CustomSelect } from '@/components/ui/CustomSelect';
import type { ColaboradorPonto } from '../../types';

interface EspelhoHeaderToolbarProps {
  mode: 'self' | 'admin';
  mes: string;
  isCurrentMonth: boolean;
  hasEspelho: boolean;
  funcionarios?: ColaboradorPonto[];
  selectedColabId?: string;
  onSelectColab?: (id: string) => void;
  onChangeMes: (mes: string) => void;
  onExportCsv: () => void;
  onOpenNewAjuste?: () => void;
}

const MESES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

function formatMesLabel(mesAno: string): string {
  const [y, m] = mesAno.split('-');
  const idx = Number(m) - 1;
  if (!y || Number.isNaN(idx) || idx < 0 || idx > 11) return mesAno;
  return `${MESES_PT[idx]} ${y}`;
}

function shiftMonth(mesAno: string, delta: number): string {
  const [yStr, mStr] = mesAno.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (Number.isNaN(y) || Number.isNaN(m)) return mesAno;
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function getCurrentYearMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function EspelhoHeaderToolbar({
  mode,
  mes,
  isCurrentMonth,
  hasEspelho,
  funcionarios = [],
  selectedColabId = '',
  onSelectColab,
  onChangeMes,
  onExportCsv,
  onOpenNewAjuste,
}: EspelhoHeaderToolbarProps) {
  const monthInputRef = useRef<HTMLInputElement>(null);

  const funcionarioOptions = funcionarios.map((f) => ({
    value: f.id,
    label: `${f.nome} — ${f.departamento_nome || f.cargo}`,
    icon: Users,
  }));

  const handleOpenMonthPicker = () => {
    const el = monthInputRef.current;
    if (!el) return;
    if ('showPicker' in el && typeof el.showPicker === 'function') {
      try {
        el.showPicker();
        return;
      } catch {
        // Fallback focus
      }
    }
    el.focus();
    el.click();
  };

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs space-y-4">
      {/* Linha Superior: Título + Navegador de Competência + Ações Principais */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight leading-tight">
              {mode === 'admin'
                ? 'Espelho Geral da Equipe'
                : 'Meu Espelho de Ponto'}
            </h1>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                mode === 'admin'
                  ? 'bg-purple-100 text-purple-800'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {mode === 'admin' ? 'Gestão ADM-01' : 'Folha Individual'}
            </span>
          </div>
          <p className="text-[11px] sm:text-xs font-medium text-slate-500 mt-1">
            {mode === 'admin'
              ? 'Audite batidas no calendário mensal, edite horários ou inclua lançamentos manuais na folha.'
              : 'Selecione qualquer dia no calendário para conferir suas batidas, saldo de horas e solicitar ajustes.'}
          </p>
        </div>

        {/* Controles de Competência + Exportar + Novo Ajuste */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Seletor de Competência (Stepper + Picker) */}
          <div className="inline-flex items-center bg-slate-50 border border-slate-200/90 rounded-2xl p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => onChangeMes(shiftMonth(mes, -1))}
              title="Mês anterior"
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-white transition-all cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={handleOpenMonthPicker}
                title="Selecionar mês e ano"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-white text-xs font-black text-slate-800 transition-all cursor-pointer min-w-[142px] justify-center"
              >
                <Calendar className="w-3.5 h-3.5 text-red-600 shrink-0" />
                <span>{formatMesLabel(mes)}</span>
              </button>
              <input
                ref={monthInputRef}
                type="month"
                value={mes}
                onChange={(e) => {
                  if (e.target.value) onChangeMes(e.target.value);
                }}
                aria-label="Selecionar competência mês e ano"
                className="sr-only"
              />
            </div>

            <button
              type="button"
              onClick={() => onChangeMes(shiftMonth(mes, 1))}
              title="Próximo mês"
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-white transition-all cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {!isCurrentMonth && (
            <button
              type="button"
              onClick={() => onChangeMes(getCurrentYearMonth())}
              title="Voltar para o mês atual"
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-600 transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Mês Atual</span>
            </button>
          )}

          {mode === 'self' && onOpenNewAjuste && (
            <button
              type="button"
              onClick={onOpenNewAjuste}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black shadow-sm transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-amber-400" />
              <span>Solicitar Ajuste</span>
            </button>
          )}

          {hasEspelho && (
            <button
              type="button"
              onClick={onExportCsv}
              title="Baixar espelho mensal em planilha CSV"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/90 text-xs font-black transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden sm:inline">Exportar CSV</span>
            </button>
          )}
        </div>
      </div>

      {/* Seletor de Funcionário (exclusivo modo Administrativo) */}
      {mode === 'admin' && funcionarioOptions.length > 0 && (
        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-2.5">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 shrink-0">
            Colaborador Selecionado:
          </span>
          <div className="w-full sm:max-w-md">
            <CustomSelect
              value={selectedColabId}
              onChange={(val) => onSelectColab?.(val)}
              options={funcionarioOptions}
              placeholder="Selecione um colaborador..."
              ariaLabel="Selecionar colaborador"
              fullWidth
              activeColorClass="bg-slate-50 border-slate-200 text-slate-900"
            />
          </div>
        </div>
      )}

      {/* Linha Inferior: Legenda do Calendário */}
      <div className="pt-3 border-t border-slate-100 flex items-center gap-4 text-[11px] font-bold text-slate-500 flex-wrap">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          Com registro
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
          Parcial / Ajuste pendente
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
          Falta / Sem batida
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
          Folga / Futuro
        </span>
      </div>
    </div>
  );
}
