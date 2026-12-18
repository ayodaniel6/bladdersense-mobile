import { getStatusColor, type EntryMap, type ProgressField, type TrackingEntry } from '@/content/progress-fields';
import { localDateString } from '@/lib/date';

/*
 * Period and chart helpers for the Progress screen and the PDF report.
 * getPeriodDays / normalizeDate / buildEntryMap are ports of the web's
 * pages/Progress.jsx; chartLayout is the geometry of components/ProgressChart.jsx,
 * shared by the on-screen chart and the report.
 */

/*
 * The calendar dates for one period of `length` days (7 or 30).
 * offset 0 = the period ending today, 1 = the one before that, and so on.
 */
export function getPeriodDays(length: number, offset = 0, now = new Date()) {
  const days: string[] = [];
  const today = new Date(now);
  today.setHours(12, 0, 0, 0);
  const anchor = length * offset;

  for (let i = length - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - anchor - i);
    days.push(localDateString(d));
  }

  return days;
}

// The API may send "2026-08-30" or "2026-08-30T00:00:00.000Z": only the calendar date matters.
export function normalizeDate(value: unknown) {
  if (!value) return '';
  if (typeof value === 'string') return value.slice(0, 10);
  return localDateString(new Date(value as number));
}

export function buildEntryMap(entries: TrackingEntry[]): EntryMap {
  const map: EntryMap = {};
  entries.forEach((entry) => {
    const date = normalizeDate(entry.entryDate);
    if (date) map[date] = entry;
  });
  return map;
}

/*
 * Column chart geometry. Each answer gets its own gridline; a day's column
 * rises to the line of that day's answer. The lowest answer still gets a
 * short column, so "0" or "None" never looks like a day with no record.
 */
export type ChartDims = {
  width: number;
  axisW: number; // room for the answer labels on the left
  top: number;
  plotH: number;
  dayH: number; // room for the day labels under the baseline
  maxBarW: number;
  radius: number;
};

export const WEEK = 7;

export function chartLayout(field: ProgressField, days: string[], entryMap: EntryMap, dims: ChartDims) {
  const { width, axisW, top, plotH, dayH, maxBarW, radius } = dims;
  const step = plotH / field.options.length;
  const band = (width - axisW) / days.length;
  const baseline = top + plotH;
  const barW = Math.min(maxBarW, band * 0.6);
  const everyDay = days.length <= WEEK;
  const levelY = (i: number) => baseline - step * (i + 1);

  const levels = field.options.map((option, i) => ({ option, y: levelY(i) }));

  const columns = days.map((date, d) => {
    const value = entryMap[date]?.[field.id] ?? null;
    const idx = value ? field.options.indexOf(value) : -1;
    const cx = axisW + band * d + band / 2;
    // Long periods: a date only every 7th day, counting back from the last
    const showDate = everyDay || (days.length - 1 - d) % WEEK === 0;
    return {
      date,
      value,
      cx,
      x: cx - band / 2,
      showDate,
      bar:
        idx >= 0
          ? {
              path: columnPath(cx - barW / 2, levelY(idx), barW, baseline - levelY(idx), radius),
              color: getStatusColor(value, field),
            }
          : null,
    };
  });

  return { width, height: baseline + dayH, top, plotH, dayH, axisW, band, baseline, everyDay, levels, columns };
}

// Rounded top, square at the baseline
function columnPath(x: number, y: number, w: number, h: number, radius: number) {
  const r = Math.min(radius, h, w / 3);
  return [
    `M${x},${y + h}`,
    `V${y + r}`,
    `Q${x},${y} ${x + r},${y}`,
    `H${x + w - r}`,
    `Q${x + w},${y} ${x + w},${y + r}`,
    `V${y + h}`,
    'Z',
  ].join(' ');
}
