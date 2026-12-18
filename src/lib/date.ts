/*
 * Today's date as YYYY-MM-DD in the user's own timezone (port of the web's
 * utils/date.js). toISOString() would give the UTC date instead, which is
 * still "yesterday" shortly after midnight in the UK during summer time.
 */
export function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

/*
 * The web formats dates with toLocaleDateString('en-GB', …). These build the
 * same text by hand, so it doesn't depend on the phone's date-formatting
 * support. A script checks them against the browser's output.
 */
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// A YYYY-MM-DD date, read at midday so the day can't slip across a timezone boundary
const atMidday = (dateStr: string) => new Date(`${dateStr}T12:00:00`);

// "Friday, 18 December 2026"
export function fullDate(d = new Date()) {
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

// "18 December 2026"
export function dayMonthYear(d = new Date()) {
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

// "Tue 27"
export function shortDate(dateStr: string) {
  const d = atMidday(dateStr);
  return `${WEEKDAYS[d.getDay()].slice(0, 3)} ${d.getDate()}`;
}

// "27 October"
export function longDate(dateStr: string) {
  const d = atMidday(dateStr);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

// "28 Oct" (en-GB writes September as "Sept")
export function dayMonth(dateStr: string) {
  const d = atMidday(dateStr);
  const month = MONTHS[d.getMonth()];
  return `${d.getDate()} ${month === 'September' ? 'Sept' : month.slice(0, 3)}`;
}

// "27 October 2026" for a YYYY-MM-DD date
export function yearDate(dateStr: string) {
  return dayMonthYear(atMidday(dateStr));
}
