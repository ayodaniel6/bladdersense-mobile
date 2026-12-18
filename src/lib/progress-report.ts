import { Platform } from 'react-native';

import {
  PROGRESS_FIELDS,
  STATUS_COLORS,
  STATUS_LABELS,
  TREND_LABELS,
  getStatusColor,
  summarizeField,
  type EntryMap,
  type ProgressField,
} from '@/content/progress-fields';
import { dayMonth, dayMonthYear, shortDate, yearDate } from '@/lib/date';
import { chartLayout, WEEK } from '@/lib/progress';
import type { User } from '@/lib/session';

/*
 * A4 PDF of one period's tracking (7 or 30 days): native port of the web's
 * utils/progressReport.js, with the same sections, wording and colours.
 *
 * The web draws the PDF with jsPDF. Here it's written as HTML and turned
 * into a PDF by the phone (expo-print), then handed to the share sheet,
 * where it can be saved to Files, printed, or sent by email.
 *
 * 7 days: daily table, a chart per item and the notes, on one page when
 * the notes are short. 30 days: a summary per item and the charts on
 * page 1; the full daily table and notes follow.
 */

const NAVY = '#1F4E79';
const TEXT = '#1a1a1a';
const MUTED = '#4a5568';
const GRID = '#d5dde6';

// A4 at 72 points per inch, and the page margins (iOS takes these; Android reads @page)
const PAGE = { width: 595, height: 842 };
const MARGINS_MM = { top: 12, side: 16, bottom: 14 };
const MM_TO_PT = 72 / 25.4;

// Chart sizes in mm: two charts per row across the 178mm content width
const CONTENT_W = 210 - MARGINS_MM.side * 2;
const CHART_GAP = 10;
const CHART_W = (CONTENT_W - CHART_GAP) / 2;

const escapeHtml = (text: unknown) =>
  String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// "Tue 28" within a week; "Tue 28 Oct" when a period spans months
const dayLabel = (date: string, isWeek: boolean) =>
  isWeek ? shortDate(date) : `${shortDate(date).split(' ')[0]} ${dayMonth(date)}`;

const dot = (color: string) => `<span class="dot" style="background:${color}"></span>`;

function chartSvg(field: ProgressField, days: string[], entryMap: EntryMap, chartH: number) {
  // The title sits above the drawing in HTML; everything below is in mm
  const svgH = chartH - 9;
  const dayH = 6;
  const top = 1;
  const axisW = Math.max(...field.options.map((o) => o.length)) * 1.5 + 4;
  const chart = chartLayout(field, days, entryMap, {
    width: CHART_W,
    axisW,
    top,
    plotH: svgH - top - dayH,
    dayH,
    maxBarW: 5,
    radius: 0.9,
  });

  const parts: string[] = [];
  chart.levels.forEach(({ option, y }) => {
    parts.push(`<line x1="${axisW}" x2="${CHART_W}" y1="${y}" y2="${y}" stroke="${GRID}" stroke-width="0.2"/>`);
    parts.push(
      `<text x="${axisW - 2}" y="${y + 0.9}" text-anchor="end" font-size="2.65" fill="${MUTED}">${escapeHtml(option)}</text>`
    );
  });
  parts.push(
    `<line x1="${axisW}" x2="${CHART_W}" y1="${chart.baseline}" y2="${chart.baseline}" stroke="#8a99a8" stroke-width="0.3"/>`
  );
  chart.columns.forEach((col) => {
    if (col.bar) {
      parts.push(`<path d="${col.bar.path}" fill="${col.bar.color}"/>`);
    } else if (chart.everyDay) {
      parts.push(`<text x="${col.cx}" y="${chart.baseline - 1.5}" text-anchor="middle" font-size="2.8" fill="${MUTED}">-</text>`);
    }
    // Long periods: a date every 7th day, counting back from the last
    if (col.showDate) {
      // Keep the last date ("18 Dec") inside the chart's right edge
      const labelX = chart.everyDay ? col.cx : Math.min(col.cx, CHART_W - 4.5);
      parts.push(
        `<text x="${labelX}" y="${chart.baseline + 4}" text-anchor="middle" font-size="${chart.everyDay ? 2.65 : 2.3}" fill="${TEXT}">${escapeHtml(
          chart.everyDay ? shortDate(col.date).split(' ')[0] : dayMonth(col.date)
        )}</text>`
      );
    }
  });

  return `<div class="chart" style="height:${chartH}mm">
  <div class="chart-title">${escapeHtml(field.label)}</div>
  <svg width="${CHART_W}mm" height="${svgH}mm" viewBox="0 0 ${CHART_W} ${svgH}">${parts.join('')}</svg>
</div>`;
}

// Five charts, two per row; `slot` fills the free space beside the last one
function chartsGrid(days: string[], entryMap: EntryMap, chartH: number, slot = '') {
  const cells = PROGRESS_FIELDS.map((field) => chartSvg(field, days, entryMap, chartH));
  if (cells.length % 2 === 1) cells.push(slot);
  const rows: string[] = [];
  for (let i = 0; i < cells.length; i += 2) {
    rows.push(`<div class="chart-row">${cells[i]}<div class="chart-gap"></div>${cells[i + 1] || ''}</div>`);
  }
  return rows.join('');
}

function dailyTable(days: string[], entryMap: EntryMap, isWeek: boolean) {
  const head = `<thead><tr><th class="day-col">Day</th>${PROGRESS_FIELDS.map(
    (f) => `<th>${escapeHtml(f.label)}</th>`
  ).join('')}</tr></thead>`;
  const rows = days
    .map((date) => {
      const entry = entryMap[date];
      const cells = PROGRESS_FIELDS.map((field) => {
        const value = entry?.[field.id];
        if (!value) return `<td class="muted">${entry ? '-' : 'Not recorded'}</td>`;
        // Coloured dot beside the answer; the words carry the meaning
        return `<td>${dot(getStatusColor(value, field))}${escapeHtml(value)}</td>`;
      }).join('');
      return `<tr><td>${dayLabel(date, isWeek)}</td>${cells}</tr>`;
    })
    .join('');
  return `<table class="daily ${isWeek ? 'week' : 'month'}">${head}<tbody>${rows}</tbody></table>`;
}

function colourKey() {
  const items = (Object.keys(STATUS_LABELS) as (keyof typeof STATUS_LABELS)[])
    .map((status) => `<span class="key-item">${dot(STATUS_COLORS[status])}${STATUS_LABELS[status]}</span>`)
    .join('');
  return `<p class="key">${items}<span class="muted">Stress: 1 = very calm, 5 = very stressed</span></p>`;
}

function summaryTable(days: string[], entryMap: EntryMap) {
  const rows = PROGRESS_FIELDS.map((field) => {
    const { recorded, counts, headline, trend } = summarizeField(field, days, entryMap);
    const countText = field.options.map((o) => `<span class="count">${escapeHtml(o)}: ${counts[o]}</span>`).join(' ');
    const trendLabel = TREND_LABELS[trend];
    const trendCell =
      trend === 'insufficient'
        ? '<td class="muted">Not enough records</td>'
        : `<td>${dot(trendLabel.color)}${trendLabel.text}</td>`;
    return `<tr><td class="bold">${escapeHtml(field.label)}</td><td>${
      recorded ? escapeHtml(headline) : 'No answers'
    }</td>${trendCell}<td>${countText}</td></tr>`;
  }).join('');
  return `<table class="summary"><thead><tr><th style="width:40mm">Item</th><th style="width:46mm">Overall</th><th style="width:34mm">Trend</th><th>Days per answer</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function notesList(dates: string[], entryMap: EntryMap, isWeek: boolean, compact: boolean) {
  return dates
    .map(
      (date) =>
        `<div class="note${compact ? ' compact' : ''}"><span class="note-date">${
          compact ? shortDate(date) : dayLabel(date, isWeek)
        }</span><span>${escapeHtml(entryMap[date]?.notes)}</span></div>`
    )
    .join('');
}

export function reportFileName(days: string[]) {
  return `bladdersense-${days.length}-day-progress-${days[0]}-to-${days[days.length - 1]}.pdf`;
}

export function buildReportHtml({
  days,
  entryMap,
  user,
  now = new Date(),
}: {
  days: string[];
  entryMap: EntryMap;
  user: User | null;
  now?: Date;
}) {
  const isWeek = days.length <= WEEK;
  const name = user ? [user.preferredName || user.firstName, user.lastName].filter(Boolean).join(' ') : '';
  const recorded = days.filter((date) => entryMap[date]).length;
  const percent = Math.round((recorded / days.length) * 100);

  const details = [
    name && ['Name', escapeHtml(name)],
    ['Period', `${yearDate(days[0])} to ${yearDate(days[days.length - 1])}`],
    ['Days recorded', isWeek ? `${recorded} of ${days.length}` : `${recorded} of ${days.length} (${percent}%)`],
    ['Report created', dayMonthYear(now)],
  ].filter(Boolean) as string[][];

  const notes = days.filter((date) => entryMap[date]?.notes);
  let body = '';
  let notesPlaced = false;

  if (isWeek) {
    const chartH = 33;
    /*
     * With an odd number of charts the last row has a free slot on the right.
     * Short notes go there so a typical week fits on one page; longer ones get
     * their own section below. About 45 characters fit on a line of the slot,
     * and about 6 lines fit under its title.
     */
    const slotLines = notes.reduce(
      (total, date) => total + Math.max(1, Math.ceil(String(entryMap[date]?.notes).length / 45)),
      0
    );
    let slot = '';
    if (notes.length > 0 && PROGRESS_FIELDS.length % 2 === 1 && slotLines <= 6) {
      slot = `<div class="chart" style="height:${chartH}mm"><div class="chart-title">Your notes</div>${notesList(
        notes,
        entryMap,
        isWeek,
        true
      )}</div>`;
      notesPlaced = true;
    }

    body += `<h2>Daily answers</h2>${dailyTable(days, entryMap, isWeek)}`;
    body += colourKey();
    body += `<h2>Your week at a glance</h2>${chartsGrid(days, entryMap, chartH, slot)}`;
  } else {
    body += `<h2>Summary</h2>${summaryTable(days, entryMap)}`;
    body += `<p class="small muted">Trend compares the second half of the period with the first half. "Night-time urination" counts 3+ as 3.</p>`;
    body += colourKey();
    body += `<h2>Your ${days.length} days at a glance</h2>${chartsGrid(days, entryMap, 36)}`;
    body += `<h2 class="new-page">Daily answers</h2>${dailyTable(days, entryMap, isWeek)}`;
  }

  if (notes.length > 0 && !notesPlaced) {
    body += `<div class="notes"><h2>Your notes</h2>${notesList(notes, entryMap, isWeek, false)}</div>`;
  }

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${escapeHtml(reportFileName(days))}</title>
<style>
  @page { size: A4; margin: ${MARGINS_MM.top}mm ${MARGINS_MM.side}mm ${MARGINS_MM.bottom}mm; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body { font-family: Helvetica, Arial, sans-serif; color: ${TEXT}; font-size: 11pt; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .band { background: ${NAVY}; color: #fff; padding: 4mm 5mm; border-radius: 2mm; }
  .band h1 { margin: 0; font-size: 18pt; }
  .band p { margin: 1mm 0 0; font-size: 12pt; }
  .details { margin: 5mm 0 2mm; border-collapse: collapse; }
  .details td { padding: 0.6mm 0; font-size: 11pt; vertical-align: top; }
  .details td:first-child { font-weight: bold; width: 34mm; }
  h2 { color: ${NAVY}; font-size: 12.5pt; margin: 5mm 0 2mm; break-after: avoid; page-break-after: avoid; }
  h2.new-page { break-before: page; page-break-before: always; margin-top: 0; }
  table { width: 100%; border-collapse: collapse; }
  th { background: #eaf3fb; color: ${NAVY}; font-size: 8.5pt; text-align: left; padding: 1.6mm 2mm; vertical-align: top; }
  td { padding: 1.2mm 2mm; font-size: 9.5pt; vertical-align: top; }
  tbody tr:nth-child(even) td { background: #f6f8fa; }
  tr { break-inside: avoid; page-break-inside: avoid; }
  table.daily th.day-col { width: 26mm; }
  table.daily.month td { padding-top: 0.9mm; padding-bottom: 0.9mm; }
  table.summary td { font-size: 9pt; }
  tbody tr:last-child td { border-bottom: 0.3mm solid ${GRID}; }
  .dot { display: inline-block; width: 2.6mm; height: 2.6mm; border-radius: 50%; margin-right: 1.4mm; vertical-align: -0.2mm; }
  .muted { color: ${MUTED}; }
  .bold { font-weight: bold; }
  .small { font-size: 8pt; margin: 1.5mm 0 0; }
  .key { font-size: 8.5pt; margin: 3mm 0 0; }
  .key-item { margin-right: 6mm; }
  .chart-row { display: flex; break-inside: avoid; page-break-inside: avoid; margin-bottom: 5mm; }
  .chart { width: ${CHART_W}mm; }
  .count { white-space: nowrap; margin-right: 2.5mm; }
  .chart-gap { width: ${CHART_GAP}mm; flex: none; }
  .chart-title { color: ${NAVY}; font-weight: bold; font-size: 10.5pt; height: 8mm; line-height: 6mm; }
  .chart svg { display: block; overflow: visible; }
  .note { display: flex; font-size: 10pt; margin-bottom: 3mm; break-inside: avoid; page-break-inside: avoid; }
  .note.compact { font-size: 8.5pt; margin-bottom: 1.5mm; }
  .note-date { font-weight: bold; flex: none; width: ${isWeek ? 26 : 30}mm; }
  .note.compact .note-date { width: 12mm; }
  .footer { margin-top: 8mm; padding-top: 2mm; border-top: 0.3mm solid ${GRID}; font-size: 8pt; color: ${MUTED}; break-inside: avoid; page-break-inside: avoid; }
</style></head>
<body>
  <div class="band"><h1>BladderSense</h1><p>${days.length}-Day Progress Report</p></div>
  <table class="details"><tbody>${details.map(([label, value]) => `<tr><td>${label}:</td><td>${value}</td></tr>`).join('')}</tbody></table>
  ${body}
  <p class="footer">This report supports self-management and is not a replacement for medical advice. You may wish to share it with your doctor or nurse.</p>
</body></html>`;
}

/*
 * Creates the PDF and opens the share sheet. On the web build (used only for
 * testing) the report opens in a new tab instead, ready to print.
 */
export async function shareProgressReport(args: { days: string[]; entryMap: EntryMap; user: User | null }) {
  const html = buildReportHtml(args);

  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    if (!window.open(url, '_blank')) throw new Error('Pop-up blocked');
    return;
  }

  // Loaded only when needed, like the web's jsPDF
  const [Print, Sharing, { File, Paths }] = await Promise.all([
    import('expo-print'),
    import('expo-sharing'),
    import('expo-file-system'),
  ]);

  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available');

  const m = MARGINS_MM;
  const { uri } = await Print.printToFileAsync({
    html,
    width: PAGE.width,
    height: PAGE.height,
    margins: {
      top: m.top * MM_TO_PT,
      bottom: m.bottom * MM_TO_PT,
      left: m.side * MM_TO_PT,
      right: m.side * MM_TO_PT,
    },
  });

  // Give the file the same name as the web's download
  const named = new File(Paths.cache, reportFileName(args.days));
  await new File(uri).move(named, { overwrite: true });

  await Sharing.shareAsync(named.uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: 'Share your progress report',
  });
}
