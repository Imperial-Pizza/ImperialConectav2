import { formatDateBr } from '@/features/ponto/utils/pontoFormatters';
import type { EquipeMembroDia } from '@/features/ponto/types';

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function formatNumberBr(value: number): string {
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export interface LinhaPagamentoPresenca {
  nome: string;
  isDiarista: boolean;
  diasTrabalhados: number;
  valorBase: number;
  valorTotal: number;
  chavePix: string;
  dataPagamentoBr: string;
}

export function calcularLinhasPagamentoPresenca(
  membros: EquipeMembroDia[],
  dataPagamentoIso: string
): LinhaPagamentoPresenca[] {
  const dataPagamentoBr = formatDateBr(dataPagamentoIso);

  return membros.map((item) => {
    const { colaborador, resumo_dia } = item;
    const isDiarista =
      colaborador.modalidade_remuneracao === 'diarista' ||
      colaborador.tipo_contratacao?.toLowerCase() === 'diarista' ||
      colaborador.tipo_remuneracao === 'diaria' ||
      colaborador.tipo_remuneracao === 'horista';

    const diasTrabalhados = Math.max(
      0,
      Number(
        item.dias_trabalhados_periodo ??
          (resumo_dia.batidas.length > 0 ? 1 : 0)
      )
    );

    const valorBase = Math.max(0, Number(colaborador.valor_remuneracao ?? 0));
    const valorTotal = isDiarista ? diasTrabalhados * valorBase : valorBase;

    return {
      nome: colaborador.nome.trim().toUpperCase(),
      isDiarista,
      diasTrabalhados,
      valorBase,
      valorTotal,
      chavePix: colaborador.chave_pix?.trim() || '',
      dataPagamentoBr,
    };
  });
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// ============================================================================
// 1. EXPORTAÇÃO EM CSV (.CSV)
// ============================================================================

export function exportarPresencaPagamentosCsv(params: {
  dataInicio: string;
  dataFim: string;
  dataPagamentoIso: string;
  membros: EquipeMembroDia[];
}): void {
  const { dataInicio, dataFim, dataPagamentoIso, membros } = params;
  const linhas = calcularLinhasPagamentoPresenca(membros, dataPagamentoIso);

  const escapeCsvCell = (val: string) => {
    if (val.includes(';') || val.includes('"') || val.includes('\n')) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };

  const header = [
    'Nome do funcionário',
    'Chave ou código Pix',
    'Valor',
    'Data de pagamento',
  ].join(';');

  const rows = linhas.map((l) =>
    [
      escapeCsvCell(l.nome),
      escapeCsvCell(l.chavePix),
      escapeCsvCell(formatNumberBr(l.valorTotal)),
      escapeCsvCell(l.dataPagamentoBr),
    ].join(';')
  );

  const content = `\uFEFF${[header, ...rows].join('\r\n')}`;
  const sufixo =
    dataInicio === dataFim ? dataInicio : `${dataInicio}_a_${dataFim}`;

  triggerBlobDownload(
    new Blob([content], { type: 'text/csv;charset=utf-8;' }),
    `pagamentos_pix_${sufixo}.csv`
  );
}

// ============================================================================
// 2. EXPORTAÇÃO EM PLANILHA EXCEL NATIVA (.XLSX)
// ============================================================================

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZipStore(files: { name: string; data: Uint8Array }[]): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const data = file.data;
    const crc = crc32(data);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8
    lv.setUint16(8, 0, true); // Store
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    localParts.push(localHeader, data);
    centralParts.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  const centralSize = centralParts.reduce((acc, p) => acc + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLen = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const part of localParts) {
    out.set(part, pos);
    pos += part.length;
  }
  for (const part of centralParts) {
    out.set(part, pos);
    pos += part.length;
  }
  out.set(eocd, pos);
  return out;
}

export function exportarPresencaPagamentosXlsx(params: {
  dataInicio: string;
  dataFim: string;
  dataPagamentoIso: string;
  membros: EquipeMembroDia[];
}): void {
  const { dataInicio, dataFim, dataPagamentoIso, membros } = params;
  const linhas = calcularLinhasPagamentoPresenca(membros, dataPagamentoIso);
  const encoder = new TextEncoder();

  const headerRowXml = `<row r="1" ht="22" customHeight="1">
    <c r="A1" s="1" t="inlineStr"><is><t>Nome do funcionário</t></is></c>
    <c r="B1" s="1" t="inlineStr"><is><t>Chave ou código Pix</t></is></c>
    <c r="C1" s="1" t="inlineStr"><is><t>Valor</t></is></c>
    <c r="D1" s="1" t="inlineStr"><is><t>Data de pagamento</t></is></c>
  </row>`;

  const dataRowsXml = linhas
    .map((l, idx) => {
      const r = idx + 2;
      return `<row r="${r}" ht="19" customHeight="1">
        <c r="A${r}" s="2" t="inlineStr"><is><t>${escapeXml(l.nome)}</t></is></c>
        <c r="B${r}" s="2" t="inlineStr"><is><t>${escapeXml(l.chavePix)}</t></is></c>
        <c r="C${r}" s="3"><v>${l.valorTotal.toFixed(2)}</v></c>
        <c r="D${r}" s="2" t="inlineStr"><is><t>${escapeXml(l.dataPagamentoBr)}</t></is></c>
      </row>`;
    })
    .join('');

  const lastRow = Math.max(1, linhas.length + 1);

  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols>
    <col min="1" max="1" width="36" customWidth="1"/>
    <col min="2" max="2" width="34" customWidth="1"/>
    <col min="3" max="3" width="20" customWidth="1"/>
    <col min="4" max="4" width="26" customWidth="1"/>
  </cols>
  <sheetData>
    ${headerRowXml}
    ${dataRowsXml}
  </sheetData>
  <autoFilter ref="A1:D${lastRow}"/>
</worksheet>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1">
    <numFmt numFmtId="164" formatCode="#,##0.00"/>
  </numFmts>
  <fonts count="2">
    <font><sz val="11"/><color rgb="FF0F172A"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF0F172A"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFF2CC"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFD0D7DE"/></left>
      <right style="thin"><color rgb="FFD0D7DE"/></right>
      <top style="thin"><color rgb="FFD0D7DE"/></top>
      <bottom style="thin"><color rgb="FF15803D"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="4">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
  </cellXfs>
</styleSheet>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Pagamentos PIX" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

  const zipBytes = buildZipStore([
    { name: '[Content_Types].xml', data: encoder.encode(contentTypesXml) },
    { name: '_rels/.rels', data: encoder.encode(rootRelsXml) },
    { name: 'xl/workbook.xml', data: encoder.encode(workbookXml) },
    { name: 'xl/_rels/workbook.xml.rels', data: encoder.encode(workbookRelsXml) },
    { name: 'xl/styles.xml', data: encoder.encode(stylesXml) },
    { name: 'xl/worksheets/sheet1.xml', data: encoder.encode(sheetXml) },
  ]);

  const sufixo =
    dataInicio === dataFim ? dataInicio : `${dataInicio}_a_${dataFim}`;

  triggerBlobDownload(
    new Blob([zipBytes], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    `pagamentos_pix_${sufixo}.xlsx`
  );
}

// ============================================================================
// 3. EXPORTAÇÃO EM PDF LIMPO (APENAS A TABELA)
// ============================================================================

export function exportarPresencaPagamentosPdf(params: {
  dataInicio: string;
  dataFim: string;
  dataPagamentoIso: string;
  membros: EquipeMembroDia[];
}): void {
  const { dataInicio, dataFim, dataPagamentoIso, membros } = params;
  const periodoLabel =
    dataInicio === dataFim
      ? formatDateBr(dataInicio)
      : `${formatDateBr(dataInicio)} a ${formatDateBr(dataFim)}`;

  const linhas = calcularLinhasPagamentoPresenca(membros, dataPagamentoIso);

  const rowsHtml = linhas
    .map(
      (linha) => `
        <tr>
          <td>${escapeHtml(linha.nome)}</td>
          <td>${escapeHtml(linha.chavePix || '—')}</td>
          <td>${escapeHtml(formatNumberBr(linha.valorTotal))}</td>
          <td>${escapeHtml(linha.dataPagamentoBr)}</td>
        </tr>
      `
    )
    .join('');

  const existing = document.getElementById('imperial-presenca-pagamento-print');
  if (existing) {
    existing.remove();
  }

  const iframe = document.createElement('iframe');
  iframe.id = 'imperial-presenca-pagamento-print';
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

  const title = `Pagamentos PIX - ${periodoLabel}`;
  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 12mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      margin: 0;
      padding: 0;
      font-family: Calibri, 'Segoe UI', Arial, sans-serif;
      color: #0F172A;
      background: #FFFFFF;
      font-size: 11pt;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      border: 1px solid #CBD5E1;
    }
    thead th {
      background: #FFF2CC;
      color: #0F172A;
      font-weight: 700;
      padding: 8px 12px;
      border: 1px solid #CBD5E1;
      border-bottom: 2px solid #15803D;
      text-align: center;
    }
    tbody td {
      padding: 8px 12px;
      border: 1px solid #CBD5E1;
      text-align: center;
      vertical-align: middle;
    }
  </style>
</head>
<body>
  <table>
    <thead>
      <tr>
        <th>Nome do funcionário</th>
        <th>Chave ou código Pix</th>
        <th>Valor</th>
        <th>Data de pagamento</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>
</body>
</html>`;

  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
  }, 250);
}
