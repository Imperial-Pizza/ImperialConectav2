'use client';

import { useRef } from 'react';
import {
  Calendar,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Download,
  Users,
} from 'lucide-react';
import { CustomSelect } from '@/components/ui/CustomSelect';
import type { ColaboradorPonto } from '../../types';

interface EspelhoHeaderToolbarProps {
  mode: 'self' | 'admin';
  mes: string;
  hasEspelho: boolean;
  funcionarios?: ColaboradorPonto[];
  selectedColabId?: string;
  onSelectColab?: (id: string) => void;
  onChangeMes: (mes: string) => void;
  onExportCsv: () => void;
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

export function EspelhoHeaderToolbar({
  mode,
  mes,
  hasEspelho,
  funcionarios = [],
  selectedColabId = '',
  onSelectColab,
  onChangeMes,
  onExportCsv,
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
    <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl px-4 py-4 sm:px-6 sm:py-5 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Identificação da Tela */}
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-sm shrink-0">
            <CalendarClock
              className={`w-5 h-5 ${
                mode === 'admin' ? 'text-purple-400' : 'text-amber-400'
              }`}
            />
          </div>

          <div className="min-w-0">
            <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400">
              {mode === 'admin'
                ? 'Gestão Administrativa • ADM-01'
                : 'Folha de Ponto Individual'}
            </span>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight truncate">
              {mode === 'admin'
                ? 'Espelho Geral da Equipe'
                : 'Meu Espelho de Ponto'}
            </h1>
          </div>
        </div>

        {/* Ações Alinhadas na Mesma Linha e Mesma Altura */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="inline-flex items-center h-10 bg-slate-50 border border-slate-200/90 rounded-xl p-1 flex-1 sm:flex-initial justify-between">
            <button
              type="button"
              onClick={() => onChangeMes(shiftMonth(mes, -1))}
              title="Mês anterior"
              className="w-8 h-full rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-white hover:shadow-2xs transition-all cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="relative h-full">
              <button
                type="button"
                onClick={handleOpenMonthPicker}
                title="Selecionar mês e ano"
                className="h-full inline-flex items-center justify-center gap-2 px-3 rounded-lg hover:bg-white hover:shadow-2xs text-xs font-black text-slate-800 transition-all cursor-pointer min-w-[138px]"
              >
                <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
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
              className="w-8 h-full rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-white hover:shadow-2xs transition-all cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {hasEspelho && (
            <button
              type="button"
              onClick={onExportCsv}
              title="Baixar espelho mensal em planilha CSV"
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-all cursor-pointer shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Exportar CSV</span>
            </button>
          )}
        </div>
      </div>

      {/* Seletor de Funcionário (exclusivo modo Administrativo) */}
      {mode === 'admin' && funcionarioOptions.length > 0 && (
        <div className="pt-3.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-2.5">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 shrink-0">
            Colaborador:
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
    </div>
  );
}
