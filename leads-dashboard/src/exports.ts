import { FORM_LABEL, channelOf, formatDate, formatTime, pageLabel, toIst, today, type Lead } from './data';

export interface ReportInfo {
  title: string;
  period: string;
  filters: string;
}

const fileName = (ext: string) => `Praneeta-Leads-${today()}.${ext}`;

export async function exportExcel(leads: Lead[], info: ReportInfo) {
  const { default: writeExcelFile } = await import('write-excel-file/browser');
  const head = (value: string) => ({ value, fontWeight: 'bold' as const, backgroundColor: '#12352a', textColor: '#ffffff' });
  const cell = (value: string) => ({ value, type: String, wrap: true, alignVertical: 'top' as const });
  const when = (value: Date, format: string) => ({ value, type: Date, format, alignVertical: 'top' as const });

  const rows = [
    ['Date', 'Time', 'Form', 'Name', 'Phone', 'Email', 'Interest', 'Message', 'Came from page', 'Found the site through', 'Campaign'].map(head),
    ...leads.map((l) => [
      when(toIst(l.created_at), 'dd mmm yyyy'),
      when(toIst(l.created_at), 'hh:mm AM/PM'),
      cell(FORM_LABEL[l.form]),
      cell(l.name),
      cell(l.phone),
      cell(l.email),
      cell(l.interest),
      cell(l.message),
      cell(pageLabel(l.source_page)),
      cell(channelOf(l)),
      cell(l.utm_campaign),
    ]),
  ];
  await writeExcelFile(rows, {
    sheet: info.title.slice(0, 31),
    stickyRowsCount: 1,
    columns: [13, 11, 16, 22, 18, 30, 34, 50, 22, 22, 18].map((width) => ({ width })),
  }).toFile(fileName('xlsx'));
}

/** The PDF fonts only cover Latin letters; names in Telugu, Hindi or Malayalam need the browser's print. */
const LATIN = /^[\x09\x0a\x0d\x20-\x7e\xa0-\xff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026]*$/;
export const needsPrint = (leads: Lead[]) => leads.some((l) => !LATIN.test(l.name + l.interest + l.message));

export async function exportPdf(leads: Lead[], info: ReportInfo) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();

  doc.setFont('helvetica', 'bold').setFontSize(17).setTextColor('#12352a');
  doc.text(`Praneeta Developers: ${info.title}`, 12, 17);
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor('#55605a');
  doc.text(`${info.period}  |  ${leads.length} ${leads.length === 1 ? 'entry' : 'entries'}${info.filters ? `  |  ${info.filters}` : ''}`, 12, 24);

  autoTable(doc, {
    startY: 30,
    margin: { left: 12, right: 12, bottom: 14 },
    head: [['Date', 'Form', 'Name', 'Phone', 'Email', 'Interest', 'Message', 'Came from']],
    body: leads.map((l) => [
      `${formatDate(l.created_at)}\n${formatTime(l.created_at).replace(/\u202f/g, ' ')}`,
      FORM_LABEL[l.form],
      l.name,
      l.phone,
      l.email,
      l.interest,
      l.message,
      pageLabel(l.source_page),
    ]),
    styles: { fontSize: 8.5, cellPadding: 2, valign: 'top', textColor: '#1b2420', lineColor: '#dfe3dc', overflow: 'linebreak' },
    headStyles: { fillColor: '#12352a', textColor: '#ffffff' },
    alternateRowStyles: { fillColor: '#f6f7f3' },
    columnStyles: {
      0: { cellWidth: 23 },
      1: { cellWidth: 21 },
      2: { cellWidth: 29 },
      3: { cellWidth: 31 },
      4: { cellWidth: 45 },
      5: { cellWidth: 40 },
      7: { cellWidth: 27 },
    },
    rowPageBreak: 'avoid',
  });

  const pages = doc.getNumberOfPages();
  doc.setFontSize(8).setTextColor('#7a847e');
  for (let p = 1; p <= pages; p += 1) {
    doc.setPage(p);
    doc.text(`Page ${p} of ${pages}`, pageW - 12, pageH - 7, { align: 'right' });
  }
  doc.save(fileName('pdf'));
}
