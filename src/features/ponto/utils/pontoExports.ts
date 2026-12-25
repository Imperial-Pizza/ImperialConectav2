import {
  STATUS_DIA_META,
  TIPO_BATIDA_SHORT,
  formatDateBr,
  formatSecondsToHoursMinutes,
} from './pontoFormatters';
import type {
  BatidaPonto,
  EquipeMembroDia,
  EspelhoMensalData,
  PainelEquipeData,
  StatusDiaPonto,
  TipoBatida,
} from '../types';

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function nowFormattedBr(): string {
  const now = new Date();
  const dt = now.toLocaleDateString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
  });
  const hr = now.toLocaleTimeString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${dt} às ${hr}`;
}

function splitSlotsForExport(batidas: BatidaPonto[]) {
  const slots: Record<TipoBatida, string> = {
    entrada: '—',
    saida_intervalo: '—',
    volta_intervalo: '—',
    saida: '—',
  };
  const extras: string[] = [];

  for (const b of batidas) {
    if (slots[b.tipo] === '—') {
      slots[b.tipo] = b.hora;
    } else {
      extras.push(`${TIPO_BATIDA_SHORT[b.tipo]} ${b.hora}`);
    }
  }

  return { slots, extrasTxt: extras.join(', ') };
}

function detectJustificativa(batidas: BatidaPonto[]): string | null {
  for (const b of batidas) {
    if (
      b.observacao &&
      b.observacao.toLowerCase().includes('falta justificada')
    ) {
      return b.observacao;
    }
  }
  return null;
}

function statusColorsForExport(
  status: StatusDiaPonto,
  isJustified: boolean
): { bg: string; fg: string; border: string; label: string } {
  if (isJustified) {
    return {
      bg: '#EEF2FF',
      fg: '#4338CA',
      border: '#C7D2FE',
      label: 'Falta Justificada',
    };
  }

  switch (status) {
    case 'trabalhando':
      return {
        bg: '#ECFDF5',
        fg: '#047857',
        border: '#A7F3D0',
        label: STATUS_DIA_META.trabalhando.label,
      };
    case 'em_intervalo':
      return {
        bg: '#FFFBEB',
        fg: '#B45309',
        border: '#FDE68A',
        label: STATUS_DIA_META.em_intervalo.label,
      };
    case 'encerrado':
      return {
        bg: '#F1F5F9',
        fg: '#334155',
        border: '#CBD5E1',
        label: STATUS_DIA_META.encerrado.label,
      };
    default:
      return {
        bg: '#FEF2F2',
        fg: '#DC2626',
        border: '#FECACA',
        label: STATUS_DIA_META.sem_registro.label,
      };
  }
}

function downloadExcelHtml(htmlBody: string, sheetName: string, filename: string) {
  const fullDoc = `\uFEFF<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="UTF-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>${escapeHtml(sheetName)}</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body, table, td, th {
      font-family: 'Segoe UI', Calibri, Arial, sans-serif;
      font-size: 10pt;
      color: #0F172A;
    }
    table {
      border-collapse: collapse;
    }
  </style>
</head>
<body>
${htmlBody}
</body>
</html>`;

  const blob = new Blob([fullDoc], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function triggerStyledPdfPrint(title: string, bodyHtml: string) {
  const existing = document.getElementById('imperial-ponto-print-frame');
  if (existing) {
    existing.remove();
  }

  const iframe = document.createElement('iframe');
  iframe.id = 'imperial-ponto-print-frame';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) return;

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 11mm 12mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
      color: #0F172A;
      background: #FFFFFF;
      font-size: 11px;
      line-height: 1.4;
    }
    .sheet {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .brand-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 20px;
      border-radius: 18px;
      background: #0F172A;
      color: #FFFFFF;
    }
    .brand-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .brand-logo {
      width: 38px;
      height: 38px;
      border-radius: 12px;
      background: linear-gradient(135deg, #DC2626, #F59E0B);
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 900;
      font-size: 16px;
      color: #FFFFFF;
      letter-spacing: -0.5px;
    }
    .brand-title-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .brand-name {
      font-size: 15px;
      font-weight: 900;
      letter-spacing: 0.06em;
    }
    .brand-pill {
      font-size: 9px;
      font-weight: 800;
      padding: 2px 8px;
      border-radius: 999px;
      background: rgba(220, 38, 38, 0.22);
      color: #FCA5A5;
      border: 1px solid rgba(248, 113, 113, 0.35);
      letter-spacing: 0.05em;
    }
    .brand-sub {
      font-size: 10px;
      color: #94A3B8;
      margin-top: 2px;
    }
    .doc-meta {
      text-align: right;
    }
    .doc-title {
      font-size: 13px;
      font-weight: 900;
      color: #FFFFFF;
    }
    .doc-date {
      font-size: 10px;
      color: #CBD5E1;
      margin-top: 2px;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
    }
    .kpi-card {
      border: 1px solid #E2E8F0;
      background: #F8FAFC;
      border-radius: 14px;
      padding: 11px 14px;
    }
    .kpi-label {
      font-size: 9px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #64748B;
    }
    .kpi-value {
      font-size: 17px;
      font-weight: 900;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      color: #0F172A;
      margin-top: 4px;
    }
    .kpi-sub {
      font-size: 9.5px;
      color: #64748B;
      margin-top: 2px;
    }
    .table-wrap {
      border: 1px solid #E2E8F0;
      border-radius: 16px;
      overflow: hidden;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    thead tr {
      background: #F1F5F9;
      border-bottom: 1px solid #CBD5E1;
    }
    th {
      padding: 9px 10px;
      text-align: left;
      font-size: 9px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #475569;
    }
    td {
      padding: 8px 10px;
      border-bottom: 1px solid #F1F5F9;
      font-size: 10.5px;
      vertical-align: middle;
    }
    tbody tr:nth-child(even) {
      background: #FAFBFD;
    }
    .mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-weight: 700;
    }
    .badge {
      display: inline-block;
      padding: 2px 7px;
      border-radius: 999px;
      font-size: 9px;
      font-weight: 800;
      border: 1px solid transparent;
      white-space: nowrap;
    }
    .punch-chip {
      display: inline-block;
      padding: 2px 6px;
      margin: 1px 2px 1px 0;
      border-radius: 6px;
      font-size: 9.5px;
      font-weight: 800;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      background: #F1F5F9;
      border: 1px solid #CBD5E1;
      color: #0F172A;
    }
    .signatures {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 32px;
      margin-top: 26px;
      padding-top: 10px;
      page-break-inside: avoid;
    }
    .sig-box {
      border-top: 1px solid #94A3B8;
      padding-top: 6px;
      text-align: center;
      font-size: 10px;
      color: #475569;
    }
    .footer-note {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 8px;
      border-top: 1px solid #E2E8F0;
      font-size: 9px;
      color: #94A3B8;
      page-break-inside: avoid;
    }
  </style>
</head>
<body>
  <div class="sheet">
    ${bodyHtml}
  </div>
</body>
</html>`;

  doc.open();
  doc.write(html);
  doc.close();

  window.setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
  }, 220);
}

// ============================================================================
// 1. EXPORTAÇÃO DE EQUIPE ONLINE & PRESENÇA (PLANILHA .XLS + PDF)
// ============================================================================

export function exportarEquipePlanilha(
  dataIso: string,
  membros: EquipeMembroDia[]
): void {
  const dataBr = formatDateBr(dataIso);
  const emitidoEm = nowFormattedBr();

  let trabalhando = 0;
  let intervalo = 0;
  let encerrado = 0;
  let totalSegundos = 0;

  for (const m of membros) {
    totalSegundos += m.resumo_dia.segundos_trabalhados;
    if (m.resumo_dia.status_dia === 'trabalhando') trabalhando++;
    else if (m.resumo_dia.status_dia === 'em_intervalo') intervalo++;
    else if (m.resumo_dia.status_dia === 'encerrado') encerrado++;
  }

  const rowsHtml = membros
    .map(({ colaborador, resumo_dia }, index) => {
      const { slots, extrasTxt } = splitSlotsForExport(resumo_dia.batidas);
      const just = detectJustificativa(resumo_dia.batidas);
      const st = statusColorsForExport(
        resumo_dia.status_dia,
        Boolean(just)
      );
      const rowBg = index % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
      const obs =
        just ||
        resumo_dia.batidas
          .map((b) => b.observacao)
          .filter(Boolean)
          .join(' | ') ||
        '—';

      return `
      <tr style="background:${rowBg};">
        <td style="padding:7px 10px;border:1px solid #E2E8F0;font-weight:700;">${escapeHtml(colaborador.nome)}</td>
        <td style="padding:7px 10px;border:1px solid #E2E8F0;color:#475569;">${escapeHtml(colaborador.cargo)}</td>
        <td style="padding:7px 10px;border:1px solid #E2E8F0;font-weight:700;color:#334155;">${escapeHtml(colaborador.departamento_nome)}</td>
        <td style="padding:7px 10px;border:1px solid #E2E8F0;background:${st.bg};color:${st.fg};font-weight:800;text-align:center;">${escapeHtml(st.label)}</td>
        <td style="padding:7px 10px;border:1px solid #E2E8F0;text-align:center;font-family:Consolas,monospace;font-weight:700;">${escapeHtml(slots.entrada)}</td>
        <td style="padding:7px 10px;border:1px solid #E2E8F0;text-align:center;font-family:Consolas,monospace;">${escapeHtml(slots.saida_intervalo)}</td>
        <td style="padding:7px 10px;border:1px solid #E2E8F0;text-align:center;font-family:Consolas,monospace;">${escapeHtml(slots.volta_intervalo)}</td>
        <td style="padding:7px 10px;border:1px solid #E2E8F0;text-align:center;font-family:Consolas,monospace;font-weight:700;">${escapeHtml(slots.saida)}</td>
        <td style="padding:7px 10px;border:1px solid #E2E8F0;text-align:center;font-family:Consolas,monospace;font-weight:800;color:#047857;">${escapeHtml(resumo_dia.horas_trabalhadas_fmt)}</td>
        <td style="padding:7px 10px;border:1px solid #E2E8F0;text-align:center;font-family:Consolas,monospace;color:#B45309;">${escapeHtml(resumo_dia.intervalo_fmt)}</td>
        <td style="padding:7px 10px;border:1px solid #E2E8F0;color:#64748B;">${escapeHtml(extrasTxt ? `${obs} (Extras: ${extrasTxt})` : obs)}</td>
      </tr>`;
    })
    .join('');

  const html = `
  <table>
    <tr>
      <td colspan="11" style="background:#0F172A;color:#FFFFFF;padding:14px 16px;font-size:14pt;font-weight:900;">
        IMPERIAL PIZZA OS — RELATÓRIO DE EQUIPE ONLINE &amp; PRESENÇA
      </td>
    </tr>
    <tr>
      <td colspan="11" style="background:#DC2626;color:#FFFFFF;padding:4px 16px;font-size:9pt;font-weight:700;">
        Data de Referência: ${escapeHtml(dataBr)} &nbsp;|&nbsp; Emitido em: ${escapeHtml(emitidoEm)}
      </td>
    </tr>
    <tr><td colspan="11" style="height:8px;"></td></tr>
    <tr>
      <td colspan="2" style="background:#F8FAFC;border:1px solid #CBD5E1;padding:8px 10px;">
        <div style="font-size:8pt;color:#64748B;font-weight:700;">BATERAM PONTO</div>
        <div style="font-size:13pt;font-weight:900;color:#0F172A;">${membros.length}</div>
      </td>
      <td colspan="3" style="background:#ECFDF5;border:1px solid #A7F3D0;padding:8px 10px;">
        <div style="font-size:8pt;color:#047857;font-weight:700;">ONLINE / EM TURNO</div>
        <div style="font-size:13pt;font-weight:900;color:#047857;">${trabalhando}</div>
      </td>
      <td colspan="2" style="background:#FFFBEB;border:1px solid #FDE68A;padding:8px 10px;">
        <div style="font-size:8pt;color:#B45309;font-weight:700;">EM INTERVALO</div>
        <div style="font-size:13pt;font-weight:900;color:#B45309;">${intervalo}</div>
      </td>
      <td colspan="2" style="background:#EFF6FF;border:1px solid #BFDBFE;padding:8px 10px;">
        <div style="font-size:8pt;color:#1D4ED8;font-weight:700;">ENCERRADOS</div>
        <div style="font-size:13pt;font-weight:900;color:#1E3A8A;">${encerrado}</div>
      </td>
      <td colspan="2" style="background:#F8FAFC;border:1px solid #CBD5E1;padding:8px 10px;">
        <div style="font-size:8pt;color:#64748B;font-weight:700;">SOMA DE HORAS</div>
        <div style="font-size:13pt;font-weight:900;color:#0F172A;">${escapeHtml(formatSecondsToHoursMinutes(totalSegundos))}</div>
      </td>
    </tr>
    <tr><td colspan="11" style="height:8px;"></td></tr>
    <tr style="background:#0F172A;color:#FFFFFF;">
      <th style="padding:9px 10px;border:1px solid #0F172A;text-align:left;">COLABORADOR</th>
      <th style="padding:9px 10px;border:1px solid #0F172A;text-align:left;">CARGO</th>
      <th style="padding:9px 10px;border:1px solid #0F172A;text-align:left;">DEPARTAMENTO</th>
      <th style="padding:9px 10px;border:1px solid #0F172A;text-align:center;">STATUS</th>
      <th style="padding:9px 10px;border:1px solid #0F172A;text-align:center;">ENTRADA</th>
      <th style="padding:9px 10px;border:1px solid #0F172A;text-align:center;">SAÍDA INT.</th>
      <th style="padding:9px 10px;border:1px solid #0F172A;text-align:center;">VOLTA INT.</th>
      <th style="padding:9px 10px;border:1px solid #0F172A;text-align:center;">SAÍDA FINAL</th>
      <th style="padding:9px 10px;border:1px solid #0F172A;text-align:center;">TRABALHADO</th>
      <th style="padding:9px 10px;border:1px solid #0F172A;text-align:center;">INTERVALO</th>
      <th style="padding:9px 10px;border:1px solid #0F172A;text-align:left;">OBSERVAÇÕES</th>
    </tr>
    ${rowsHtml}
  </table>`;

  downloadExcelHtml(
    html,
    `Equipe ${dataBr.replace(/\//g, '-')}`,
    `imperial_equipe_online_${dataIso}.xls`
  );
}

export function exportarEquipePdf(
  dataIso: string,
  membros: EquipeMembroDia[],
  _painel?: PainelEquipeData | null
): void {
  const dataBr = formatDateBr(dataIso);
  const emitidoEm = nowFormattedBr();

  let trabalhando = 0;
  let intervalo = 0;
  let encerrado = 0;
  let totalSegundos = 0;

  for (const m of membros) {
    totalSegundos += m.resumo_dia.segundos_trabalhados;
    if (m.resumo_dia.status_dia === 'trabalhando') trabalhando++;
    else if (m.resumo_dia.status_dia === 'em_intervalo') intervalo++;
    else if (m.resumo_dia.status_dia === 'encerrado') encerrado++;
  }

  const rowsHtml = membros
    .map(({ colaborador, resumo_dia }) => {
      const just = detectJustificativa(resumo_dia.batidas);
      const st = statusColorsForExport(
        resumo_dia.status_dia,
        Boolean(just)
      );
      const batidasHtml = resumo_dia.batidas
        .map(
          (b) =>
            `<span class="punch-chip">${escapeHtml(TIPO_BATIDA_SHORT[b.tipo])} ${escapeHtml(b.hora)}</span>`
        )
        .join('');

      return `
      <tr>
        <td>
          <div style="font-weight:800;color:#0F172A;">${escapeHtml(colaborador.nome)}</div>
          <div style="font-size:9.5px;color:#64748B;">${escapeHtml(colaborador.cargo)}</div>
        </td>
        <td style="font-weight:700;color:#334155;">${escapeHtml(colaborador.departamento_nome)}</td>
        <td>
          <span class="badge" style="background:${st.bg};color:${st.fg};border-color:${st.border};">
            ${escapeHtml(st.label)}
          </span>
        </td>
        <td>${batidasHtml || '—'}</td>
        <td class="mono" style="text-align:right;color:#047857;">${escapeHtml(resumo_dia.horas_trabalhadas_fmt)}</td>
        <td class="mono" style="text-align:right;color:#B45309;">${escapeHtml(resumo_dia.intervalo_fmt)}</td>
      </tr>`;
    })
    .join('');

  const bodyHtml = `
    <div class="brand-header">
      <div class="brand-left">
        <div class="brand-logo">IP</div>
        <div>
          <div class="brand-title-row">
            <span class="brand-name">IMPERIAL</span>
            <span class="brand-pill">PIZZA OS</span>
          </div>
          <div class="brand-sub">Sistema Integrado de Operações • Departamento Administrativo</div>
        </div>
      </div>
      <div class="doc-meta">
        <div class="doc-title">Relatório de Equipe Online &amp; Presença</div>
        <div class="doc-date">Data: ${escapeHtml(dataBr)} • Emitido em ${escapeHtml(emitidoEm)}</div>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Bateram Ponto</div>
        <div class="kpi-value">${membros.length}</div>
        <div class="kpi-sub">Colaboradores presentes</div>
      </div>
      <div class="kpi-card" style="background:#ECFDF5;border-color:#A7F3D0;">
        <div class="kpi-label" style="color:#047857;">Online / Em Turno</div>
        <div class="kpi-value" style="color:#047857;">${trabalhando}</div>
        <div class="kpi-sub">Expediente em andamento</div>
      </div>
      <div class="kpi-card" style="background:#FFFBEB;border-color:#FDE68A;">
        <div class="kpi-label" style="color:#B45309;">Em Intervalo</div>
        <div class="kpi-value" style="color:#B45309;">${intervalo}</div>
        <div class="kpi-sub">Em pausa / refeição</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Encerrados • Horas</div>
        <div class="kpi-value">${encerrado} <span style="font-size:11px;color:#64748B;">(${escapeHtml(formatSecondsToHoursMinutes(totalSegundos))})</span></div>
        <div class="kpi-sub">Soma total trabalhada</div>
      </div>
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Colaborador</th>
            <th>Departamento</th>
            <th>Status</th>
            <th>Marcações Registradas</th>
            <th style="text-align:right;">Trabalhado</th>
            <th style="text-align:right;">Intervalo</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </div>

    <div class="footer-note">
      <span>IMPERIAL PIZZA • SISTEMA DE OPERAÇÕES V4.0</span>
      <span>Relatório auditável gerado pelo módulo de Batida de Ponto</span>
    </div>
  `;

  triggerStyledPdfPrint(`Imperial Pizza - Equipe Online ${dataBr}`, bodyHtml);
}

// ============================================================================
// 2. EXPORTAÇÃO DE ESPELHO DE PONTO MENSAL (PLANILHA .XLS + PDF)
// ============================================================================

export function exportarEspelhoPlanilha(espelho: EspelhoMensalData): void {
  const emitidoEm = nowFormattedBr();
  const colab = espelho.colaborador;

  const rowsHtml = espelho.dias
    .map((dia, index) => {
      const { slots, extrasTxt } = splitSlotsForExport(dia.resumo.batidas);
      const just = detectJustificativa(dia.resumo.batidas);
      const hasBatidas = dia.resumo.batidas.length > 0;

      const statusInfo = hasBatidas
        ? statusColorsForExport(dia.resumo.status_dia, Boolean(just))
        : dia.fim_de_semana
        ? {
            bg: '#F8FAFC',
            fg: '#94A3B8',
            border: '#E2E8F0',
            label: 'Fim de Semana',
          }
        : dia.is_futuro
        ? {
            bg: '#FFFFFF',
            fg: '#CBD5E1',
            border: '#E2E8F0',
            label: 'Data Futura',
          }
        : statusColorsForExport('sem_registro', false);

      const rowBg = dia.fim_de_semana
        ? '#F8FAFC'
        : index % 2 === 0
        ? '#FFFFFF'
        : '#FAFBFD';

      const obs =
        just ||
        dia.resumo.batidas
          .map((b) => b.observacao)
          .filter(Boolean)
          .join(' | ') ||
        '—';

      return `
      <tr style="background:${rowBg};">
        <td style="padding:6px 10px;border:1px solid #E2E8F0;font-family:Consolas,monospace;font-weight:700;">${escapeHtml(formatDateBr(dia.data))}</td>
        <td style="padding:6px 10px;border:1px solid #E2E8F0;color:#64748B;font-weight:700;">${escapeHtml(dia.dia_semana)}</td>
        <td style="padding:6px 10px;border:1px solid #E2E8F0;text-align:center;font-family:Consolas,monospace;font-weight:700;">${escapeHtml(slots.entrada)}</td>
        <td style="padding:6px 10px;border:1px solid #E2E8F0;text-align:center;font-family:Consolas,monospace;">${escapeHtml(slots.saida_intervalo)}</td>
        <td style="padding:6px 10px;border:1px solid #E2E8F0;text-align:center;font-family:Consolas,monospace;">${escapeHtml(slots.volta_intervalo)}</td>
        <td style="padding:6px 10px;border:1px solid #E2E8F0;text-align:center;font-family:Consolas,monospace;font-weight:700;">${escapeHtml(slots.saida)}</td>
        <td style="padding:6px 10px;border:1px solid #E2E8F0;text-align:center;font-family:Consolas,monospace;font-weight:800;color:${hasBatidas ? '#047857' : '#CBD5E1'};">${escapeHtml(hasBatidas ? dia.resumo.horas_trabalhadas_fmt : '—')}</td>
        <td style="padding:6px 10px;border:1px solid #E2E8F0;text-align:center;font-family:Consolas,monospace;color:${dia.resumo.segundos_intervalo > 0 ? '#B45309' : '#CBD5E1'};">${escapeHtml(dia.resumo.segundos_intervalo > 0 ? dia.resumo.intervalo_fmt : '—')}</td>
        <td style="padding:6px 10px;border:1px solid #E2E8F0;background:${statusInfo.bg};color:${statusInfo.fg};font-weight:800;text-align:center;">${escapeHtml(statusInfo.label)}</td>
        <td style="padding:6px 10px;border:1px solid #E2E8F0;color:#64748B;">${escapeHtml(extrasTxt ? `${obs} (Extras: ${extrasTxt})` : obs)}</td>
      </tr>`;
    })
    .join('');

  const html = `
  <table>
    <tr>
      <td colspan="10" style="background:#0F172A;color:#FFFFFF;padding:14px 16px;font-size:14pt;font-weight:900;">
        IMPERIAL PIZZA OS — ESPELHO DE PONTO MENSAL (${escapeHtml(espelho.mes)})
      </td>
    </tr>
    <tr>
      <td colspan="10" style="background:#DC2626;color:#FFFFFF;padding:4px 16px;font-size:9pt;font-weight:700;">
        Colaborador: ${escapeHtml(colab.nome)} &nbsp;|&nbsp; Cargo: ${escapeHtml(colab.cargo)} &nbsp;|&nbsp; Depto: ${escapeHtml(colab.departamento_nome)} &nbsp;|&nbsp; Emitido em: ${escapeHtml(emitidoEm)}
      </td>
    </tr>
    <tr><td colspan="10" style="height:8px;"></td></tr>
    <tr>
      <td colspan="3" style="background:#F8FAFC;border:1px solid #CBD5E1;padding:8px 10px;">
        <div style="font-size:8pt;color:#64748B;font-weight:700;">COLABORADOR</div>
        <div style="font-size:11pt;font-weight:900;color:#0F172A;">${escapeHtml(colab.nome)}</div>
      </td>
      <td colspan="2" style="background:#EFF6FF;border:1px solid #BFDBFE;padding:8px 10px;">
        <div style="font-size:8pt;color:#1D4ED8;font-weight:700;">DIAS TRABALHADOS</div>
        <div style="font-size:13pt;font-weight:900;color:#1E3A8A;">${espelho.totais.dias_trabalhados}</div>
      </td>
      <td colspan="3" style="background:#ECFDF5;border:1px solid #A7F3D0;padding:8px 10px;">
        <div style="font-size:8pt;color:#047857;font-weight:700;">TOTAL TRABALHADO</div>
        <div style="font-size:13pt;font-weight:900;color:#047857;">${escapeHtml(espelho.totais.horas_trabalhadas_fmt)}</div>
      </td>
      <td colspan="2" style="background:#FFFBEB;border:1px solid #FDE68A;padding:8px 10px;">
        <div style="font-size:8pt;color:#B45309;font-weight:700;">TOTAL INTERVALOS</div>
        <div style="font-size:13pt;font-weight:900;color:#B45309;">${escapeHtml(espelho.totais.intervalo_fmt)}</div>
      </td>
    </tr>
    <tr><td colspan="10" style="height:8px;"></td></tr>
    <tr style="background:#0F172A;color:#FFFFFF;">
      <th style="padding:9px 10px;border:1px solid #0F172A;text-align:left;">DATA</th>
      <th style="padding:9px 10px;border:1px solid #0F172A;text-align:left;">DIA</th>
      <th style="padding:9px 10px;border:1px solid #0F172A;text-align:center;">ENTRADA</th>
      <th style="padding:9px 10px;border:1px solid #0F172A;text-align:center;">SAÍDA INT.</th>
      <th style="padding:9px 10px;border:1px solid #0F172A;text-align:center;">VOLTA INT.</th>
      <th style="padding:9px 10px;border:1px solid #0F172A;text-align:center;">SAÍDA FINAL</th>
      <th style="padding:9px 10px;border:1px solid #0F172A;text-align:center;">TRABALHADO</th>
      <th style="padding:9px 10px;border:1px solid #0F172A;text-align:center;">INTERVALO</th>
      <th style="padding:9px 10px;border:1px solid #0F172A;text-align:center;">STATUS</th>
      <th style="padding:9px 10px;border:1px solid #0F172A;text-align:left;">OBSERVAÇÕES</th>
    </tr>
    ${rowsHtml}
    <tr style="background:#0F172A;color:#FFFFFF;font-weight:900;">
      <td colspan="6" style="padding:9px 10px;border:1px solid #0F172A;">CONSOLIDADO MENSAL (${escapeHtml(espelho.totais.dias_trabalhados)} dias • ${escapeHtml(espelho.totais.total_batidas)} batidas)</td>
      <td style="padding:9px 10px;border:1px solid #0F172A;text-align:center;font-family:Consolas,monospace;color:#6EE7B7;">${escapeHtml(espelho.totais.horas_trabalhadas_fmt)}</td>
      <td style="padding:9px 10px;border:1px solid #0F172A;text-align:center;font-family:Consolas,monospace;color:#FCD34D;">${escapeHtml(espelho.totais.intervalo_fmt)}</td>
      <td colspan="2" style="padding:9px 10px;border:1px solid #0F172A;text-align:center;">FECHAMENTO</td>
    </tr>
  </table>`;

  const slugNome = colab.nome
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_');

  downloadExcelHtml(
    html,
    `Espelho ${espelho.mes}`,
    `imperial_espelho_${slugNome}_${espelho.mes}.xls`
  );
}

export function exportarEspelhoPdf(espelho: EspelhoMensalData): void {
  const emitidoEm = nowFormattedBr();
  const colab = espelho.colaborador;

  const rowsHtml = espelho.dias
    .map((dia) => {
      const just = detectJustificativa(dia.resumo.batidas);
      const hasBatidas = dia.resumo.batidas.length > 0;

      const statusInfo = hasBatidas
        ? statusColorsForExport(dia.resumo.status_dia, Boolean(just))
        : dia.fim_de_semana
        ? {
            bg: '#F8FAFC',
            fg: '#94A3B8',
            border: '#E2E8F0',
            label: 'Folga / Fim de Semana',
          }
        : dia.is_futuro
        ? {
            bg: '#FFFFFF',
            fg: '#CBD5E1',
            border: '#F1F5F9',
            label: '—',
          }
        : statusColorsForExport('sem_registro', false);

      const batidasHtml = dia.resumo.batidas
        .map(
          (b) =>
            `<span class="punch-chip">${escapeHtml(TIPO_BATIDA_SHORT[b.tipo])} ${escapeHtml(b.hora)}</span>`
        )
        .join('');

      return `
      <tr>
        <td class="mono" style="white-space:nowrap;">${escapeHtml(formatDateBr(dia.data).slice(0, 5))} <span style="color:#94A3B8;font-weight:600;">${escapeHtml(dia.dia_semana)}</span></td>
        <td>${batidasHtml || '<span style="color:#CBD5E1;">—</span>'}${just ? `<div style="font-size:9px;color:#4338CA;font-weight:700;margin-top:2px;">${escapeHtml(just)}</div>` : ''}</td>
        <td class="mono" style="text-align:right;color:${hasBatidas ? '#047857' : '#CBD5E1'};">${escapeHtml(hasBatidas ? dia.resumo.horas_trabalhadas_fmt : '—')}</td>
        <td class="mono" style="text-align:right;color:${dia.resumo.segundos_intervalo > 0 ? '#B45309' : '#CBD5E1'};">${escapeHtml(dia.resumo.segundos_intervalo > 0 ? dia.resumo.intervalo_fmt : '—')}</td>
        <td style="text-align:right;">
          ${
            statusInfo.label === '—'
              ? '<span style="color:#CBD5E1;">—</span>'
              : `<span class="badge" style="background:${statusInfo.bg};color:${statusInfo.fg};border-color:${statusInfo.border};">${escapeHtml(statusInfo.label)}</span>`
          }
        </td>
      </tr>`;
    })
    .join('');

  const bodyHtml = `
    <div class="brand-header">
      <div class="brand-left">
        <div class="brand-logo">IP</div>
        <div>
          <div class="brand-title-row">
            <span class="brand-name">IMPERIAL</span>
            <span class="brand-pill">PIZZA OS</span>
          </div>
          <div class="brand-sub">Sistema Integrado de Operações • Folha de Ponto</div>
        </div>
      </div>
      <div class="doc-meta">
        <div class="doc-title">Espelho de Ponto (${escapeHtml(espelho.mes)})</div>
        <div class="doc-date">Emitido em ${escapeHtml(emitidoEm)}</div>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Colaborador</div>
        <div class="kpi-value" style="font-size:13px;font-family:inherit;">${escapeHtml(colab.nome)}</div>
        <div class="kpi-sub">${escapeHtml(colab.departamento_nome)} • ${escapeHtml(colab.cargo)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Dias Trabalhados</div>
        <div class="kpi-value">${espelho.totais.dias_trabalhados}</div>
        <div class="kpi-sub">${espelho.totais.total_batidas} batidas registradas</div>
      </div>
      <div class="kpi-card" style="background:#ECFDF5;border-color:#A7F3D0;">
        <div class="kpi-label" style="color:#047857;">Total Trabalhado</div>
        <div class="kpi-value" style="color:#047857;">${escapeHtml(espelho.totais.horas_trabalhadas_fmt)}</div>
        <div class="kpi-sub">Horas acumuladas na competência</div>
      </div>
      <div class="kpi-card" style="background:#FFFBEB;border-color:#FDE68A;">
        <div class="kpi-label" style="color:#B45309;">Total Intervalos</div>
        <div class="kpi-value" style="color:#B45309;">${escapeHtml(espelho.totais.intervalo_fmt)}</div>
        <div class="kpi-sub">Pausas registradas no período</div>
      </div>
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Dia</th>
            <th>Marcações de Ponto</th>
            <th style="text-align:right;">Trabalhado</th>
            <th style="text-align:right;">Intervalo</th>
            <th style="text-align:right;">Situação</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </div>

    <div class="signatures">
      <div class="sig-box">
        <strong>${escapeHtml(colab.nome)}</strong><br />
        Assinatura do Colaborador
      </div>
      <div class="sig-box">
        <strong>Departamento Administrativo (ADM-01)</strong><br />
        Imperial Pizza • Conferência e Homologação
      </div>
    </div>

    <div class="footer-note">
      <span>IMPERIAL PIZZA • SISTEMA DE OPERAÇÕES V4.0</span>
      <span>Competência ${escapeHtml(espelho.mes)} • Documento de Espelho de Ponto</span>
    </div>
  `;

  triggerStyledPdfPrint(
    `Espelho de Ponto - ${colab.nome} (${espelho.mes})`,
    bodyHtml
  );
}
