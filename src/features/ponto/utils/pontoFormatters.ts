import type {
  EspelhoMensalData,
  OrigemBatida,
  StatusDiaPonto,
  TipoBatida,
} from '../types';

export const TIPO_BATIDA_LABELS: Record<TipoBatida, string> = {
  entrada: 'Entrada',
  saida_intervalo: 'Saída p/ Intervalo',
  volta_intervalo: 'Volta do Intervalo',
  saida: 'Saída Final',
};

export const TIPO_BATIDA_SHORT: Record<TipoBatida, string> = {
  entrada: 'ENT',
  saida_intervalo: 'INT',
  volta_intervalo: 'RET',
  saida: 'SAÍ',
};

export const TIPO_BATIDA_BADGE: Record<TipoBatida, string> = {
  entrada: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  saida_intervalo: 'bg-amber-50 text-amber-700 border-amber-200',
  volta_intervalo: 'bg-blue-50 text-blue-700 border-blue-200',
  saida: 'bg-slate-100 text-slate-700 border-slate-300',
};

export const ORIGEM_BATIDA_LABELS: Record<OrigemBatida, string> = {
  web: 'Sistema Web',
  totem_pin: 'Totem PIN',
  totem_qr: 'Totem QR Code',
  manual: 'Manual (ADM)',
  ajuste: 'Ajuste Aprovado',
};

export const STATUS_DIA_META: Record<
  StatusDiaPonto,
  { label: string; badgeClass: string; dotClass: string }
> = {
  trabalhando: {
    label: 'Trabalhando',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500 animate-pulse',
  },
  em_intervalo: {
    label: 'Em Intervalo',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-500 animate-pulse',
  },
  encerrado: {
    label: 'Jornada Encerrada',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-500',
  },
  sem_registro: {
    label: 'Sem Registro',
    badgeClass: 'bg-red-50/70 text-red-600 border-red-200/80',
    dotClass: 'bg-red-400',
  },
};

export function formatSecondsToHoursMinutes(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const totalMin = Math.floor(safe / 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m`;
}

export function formatSecondsToHMS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatDateBr(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function exportarEspelhoCsv(espelho: EspelhoMensalData): void {
  const headers = [
    'Data',
    'Dia Semana',
    'Funcionário',
    'Matrícula',
    'Departamento',
    'Batidas Registradas',
    'Horas Trabalhadas',
    'Intervalo',
    'Status',
  ];

  const rows = espelho.dias.map((dia) => {
    const batidasTxt = dia.resumo.batidas
      .map((b) => `${TIPO_BATIDA_SHORT[b.tipo]} ${b.hora}`)
      .join(' | ');

    return [
      formatDateBr(dia.data),
      dia.dia_semana,
      espelho.colaborador.nome,
      espelho.colaborador.matricula || '-',
      espelho.colaborador.departamento_nome,
      batidasTxt || '-',
      dia.resumo.horas_trabalhadas_fmt,
      dia.resumo.intervalo_fmt,
      STATUS_DIA_META[dia.resumo.status_dia]?.label || dia.resumo.status_dia,
    ];
  });

  rows.push([
    `TOTAL (${espelho.mes})`,
    `${espelho.totais.dias_trabalhados} dias`,
    espelho.colaborador.nome,
    espelho.colaborador.matricula || '-',
    espelho.colaborador.departamento_nome,
    `${espelho.totais.total_batidas} batidas`,
    espelho.totais.horas_trabalhadas_fmt,
    espelho.totais.intervalo_fmt,
    'Consolidado',
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) =>
        row
          .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
          .join(';')
      )
      .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slugNome = espelho.colaborador.nome
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_');
  link.href = url;
  link.setAttribute('download', `espelho_ponto_${slugNome}_${espelho.mes}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
