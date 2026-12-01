// The pages the history tool filed (D188), as `/tbrb/history` lists them
// under its form: every month from January 2023 to this one, each with the
// pages filed under a date in it, what each did and where it came from, or
// "nothing filed", so the months not yet walked show.
import type { TbrbFiling } from './api.ts';
import { html, nothing } from './component.ts';
import { dateText } from './format.ts';

// The pages filed, month by month across the gap, so the months not yet
// walked show (D188).
export function filedList(filings: TbrbFiling[] | null, filingsError: string | null) {
  if (!filings) {
    return filingsError
      ? html`
        <section class="th-filed">
          <h2>Filed</h2>
          <p
            class="muted">The list of filings could not be read (${filingsError}); reload the page to see it.</p>
        </section>
      `
      : nothing;
  }
  const months = filingMonths(filings, today());
  return html`
    <section class="th-filed">
      <h2>Filed <span class="muted">${filedHeading(months)}</span></h2>
      <ul class="th-months">
        ${months.map((m) =>
          html`
            <li class=${m.filings.length > 0 ? '' : 'is-empty'}>
              <span class="th-month">${monthText(m.month)}</span>
              ${m.filings.length === 0 ? html`<span class="muted">nothing filed</span>` : html`
                <ul>
                  ${m.filings.map((f) =>
                    html`
                      <li>
                        ${dateText(f.snapshot_date)}
                        <span class="muted">${filingText(f)}</span>
                        ${f.source
                          ? html`<a href=${f.source} target="_blank" rel="noopener">source</a>`
                          : nothing}
                      </li>
                    `
                  )}
                </ul>
              `}
            </li>
          `
        )}
      </ul>
    </section>
  `;
}

// The months from January 2023, where the gap starts (TBRB.md), to this
// one, each with the pages filed under a date in it; a filing dated before
// 2023 opens the list at its month.
export const GAP_START = '2023-01';

export function filingMonths(
  filings: TbrbFiling[],
  today: string,
): { month: string; filings: TbrbFiling[] }[] {
  const first = [GAP_START, ...filings.map((f) => f.snapshot_date.slice(0, 7))].sort()[0];
  const months: { month: string; filings: TbrbFiling[] }[] = [];
  let [y, m] = first.split('-').map(Number);
  const last = today.slice(0, 7);
  for (;;) {
    const month = `${y}-${String(m).padStart(2, '0')}`;
    if (month > last) break;
    months.push({ month, filings: filings.filter((f) => f.snapshot_date.startsWith(month)) });
    [y, m] = m === 12 ? [y + 1, 1] : [y, m + 1];
  }
  return months;
}

// "3 of 47 months since Jan 2023": the months the list shows, from its first.
export function filedHeading(months: { month: string; filings: TbrbFiling[] }[]): string {
  const walked = months.filter((m) => m.filings.length > 0).length;
  return `${walked} of ${months.length} months since ${monthText(months[0].month)}`;
}

// "Jul 2023".
export function monthText(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
}

// One filing's line: what it did, or that it changed nothing.
export function filingText(f: TbrbFiling): string {
  const parts = [
    ...(f.stored > 0 ? [`${count(f.stored, 'list')} stored`] : []),
    ...(f.removed > 0 ? [`${count(f.removed, 'list')} of that date gone`] : []),
    ...(f.dropped > 0 ? [`${count(f.dropped, 'later copy', 'later copies')} gone`] : []),
  ];
  const corrected = f.edited ? ' · corrected by you' : '';
  if (parts.length === 0) return `the same as the lists before; nothing stored${corrected}`;
  return `${parts.join(', ')}, ${count(f.reread, 'bout rank')} changed${corrected}`;
}

// Today on the browser's clock, as the server's today() reads the machine's.
function today(): string {
  const now = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

function count(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}
