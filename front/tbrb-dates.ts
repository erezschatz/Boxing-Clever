// The history tool's date (D185, D187, D190): the day Erez gives a page,
// which the page fills in where its source names one. A date he typed is
// his and stays; a filled-in day follows the source: an archive.org
// capture's address gives the day it was taken, a month of the board's
// archive the day the board dated it, and a source that names no day
// takes a filled-in one away. A date he empties counts as not typed.
export type Dated = { date: string; dateFilled: boolean };

// The date as an address leaves it: a capture's day, or none.
export function dateFromAddress(current: Dated, url: string): Partial<Dated> {
  if (current.date !== '' && !current.dateFilled) return {};
  const taken = captureDate(url);
  return { date: taken ?? '', dateFilled: taken !== null };
}

// The date as a change of source leaves it: the new source's day, if it
// names one (the address as typed, the month chosen), or none.
export function dateOnSwitch(
  current: Dated,
  to:
    | { source: 'url'; url: string }
    | { source: 'html' }
    | { source: 'archive'; monthDate: string | null | undefined },
): Partial<Dated> {
  if (current.date !== '' && !current.dateFilled) return {};
  if (to.source === 'url') return dateFromAddress({ date: '', dateFilled: false }, to.url);
  if (to.source === 'archive' && to.monthDate) return { date: to.monthDate, dateFilled: true };
  return { date: '', dateFilled: false };
}

// The day in an archive.org capture's address, "…/web/20240614112236/…",
// as 2024-06-14; null for any other address.
export function captureDate(url: string): string | null {
  const m = url.match(/web\.archive\.org\/web\/(\d{4})(\d{2})(\d{2})\d*[a-z_]*\//);
  if (!m) return null;
  const [, y, mo, d] = m;
  const day = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d)));
  return day.getUTCMonth() === Number(mo) - 1 && day.getUTCDate() === Number(d)
    ? `${y}-${mo}-${d}`
    : null;
}
