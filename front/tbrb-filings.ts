// The pages the history tool filed (D188), as `/tbrb/history` lists them
// under its form: every month from January 2023 to this one, each with the
// pages filed under a date in it, what each did and where it came from, and
// the days lists were stored with no filing, the daily run's
// (tasks/filed-shows-stored-days.md), or "nothing filed", so the months not
// yet walked show.
import type { StoredDay, TbrbFiling } from './api.ts';
import { html, nothing } from './component.ts';
import { dateText } from './format.ts';

// The pages filed, month by month across the gap, so the months not yet
// walked show (D188).
export function filedList(
  filings: TbrbFiling[] | null,
  stored: StoredDay[] | null,
  filingsError: string | null,
) {
  if (!filings || !stored) {
    return filingsError
      ? html`
        <section class="th-filed">
          <h2>Filed</h2>
          <p
            class="muted">The list of months filed and stored could not be read (${filingsError}); reload the page to see it.</p>
        </section>
      `
      : nothing;
  }
  const months = filingMonths(filings, stored, today());
  return html`
    <section class="th-filed">
      <h2>Filed <span class="muted">${filedHeading(months)}</span></h2>
      <ul class="th-months">
        ${months.map((m) =>
          html`
            <li class=${covered(m) ? '' : 'is-empty'}>
              <span class="th-month">${monthText(m.month)}</span>
              ${!covered(m) ? html`<span class="muted">nothing filed</span>` : html`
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
                  ${m.stored.map((d) =>
                    html`
                      <li>
                        ${dateText(d.snapshot_date)}
                        <span class="muted">${storedText(d)}</span>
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
// one, each with the pages filed under a date in it and the days lists were
// stored on with no page filed under them; a filing or a stored day before
// 2023 opens the list at its month.
export const GAP_START = '2023-01';

export type FiledMonth = { month: string; filings: TbrbFiling[]; stored: StoredDay[] };

export function filingMonths(
  filings: TbrbFiling[],
  stored: StoredDay[],
  today: string,
): FiledMonth[] {
  const first = [
    GAP_START,
    ...filings.map((f) => f.snapshot_date.slice(0, 7)),
    ...stored.map((d) => d.snapshot_date.slice(0, 7)),
  ].sort()[0];
  const filed = new Set(filings.map((f) => f.snapshot_date));
  const months: FiledMonth[] = [];
  let [y, m] = first.split('-').map(Number);
  const last = today.slice(0, 7);
  for (;;) {
    const month = `${y}-${String(m).padStart(2, '0')}`;
    if (month > last) break;
    months.push({
      month,
      filings: filings.filter((f) => f.snapshot_date.startsWith(month)),
      stored: stored.filter((d) =>
        d.snapshot_date.startsWith(month) && !filed.has(d.snapshot_date)
      ),
    });
    [y, m] = m === 12 ? [y + 1, 1] : [y, m + 1];
  }
  return months;
}

// A month holds lists, filed here or stored by the daily run.
export function covered(m: FiledMonth): boolean {
  return m.filings.length > 0 || m.stored.length > 0;
}

// "3 of 47 months since Jan 2023": the months the list shows, from its
// first, and how many of them hold lists.
export function filedHeading(months: FiledMonth[]): string {
  const walked = months.filter(covered).length;
  return `${walked} of ${months.length} months since ${monthText(months[0].month)}`;
}

// A day lists were stored with no page filed under it: "17 lists stored,
// not through this page". Most are the daily run's; a page filed before the
// log began (D188, 2026-12-01) shows so too, since nothing says which.
export function storedText(d: StoredDay): string {
  return `${count(d.classes, 'list')} stored, not through this page`;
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
