// `/tbrb/history`: a past TBRB page filed under its date (TBRB.md, "History
// tool"; task 13). Erez gives an archive.org capture's address, or pastes the
// page, and its date; "Read the page" shows what filing it would do, class by
// class, with nothing stored (D183); "File these lists" files exactly the
// page shown. A capture's address names the day it was taken, which the date
// takes if he has not given one; the date is his to change (D185).
import {
  api,
  ApiError,
  byId,
  type Fighter,
  type FilePreview,
  type FileReport,
  json,
  type TbrbFiling,
  type WeightClass,
} from './api.ts';
import { Component, createRef, html, nothing, ref } from './component.ts';
import { dateText, fighterName } from './format.ts';
import { messageOf } from './router.ts';

type Source = 'url' | 'html';

type State = {
  source: Source;
  url: string;
  html: string;
  date: string;
  dateFromUrl: boolean; // the date was taken from the address, not typed
  preview: FilePreview | null;
  previewSource: string | null; // the address the preview was read from
  filings: TbrbFiling[] | null; // every page filed (D188); null until read
  filingsError: string | null; // why the filings could not be read
  said: string | null; // what the last read or filing did, or why it failed
  busy: 'reading' | 'filing' | null;
  fighters: Map<number, Fighter>;
  classes: Map<number, WeightClass>;
};

export class TbrbHistoryPage extends Component<State> {
  // After a read the preview's heading takes the focus; after a filing, or
  // a read or filing that failed, the message does, as on the names page.
  // Either way the focus is not left on the button the work disabled.
  #said = createRef<HTMLParagraphElement>();
  #preview = createRef<HTMLHeadingElement>();

  constructor() {
    super({
      source: 'url',
      url: '',
      html: '',
      date: '',
      dateFromUrl: false,
      preview: null,
      previewSource: null,
      filings: null,
      filingsError: null,
      said: null,
      busy: null,
      fighters: new Map(),
      classes: new Map(),
    });
  }

  override async load() {
    // The filings are read on their own: if they cannot be, the form and
    // its preview still work, and the list says why it is missing.
    const filings = api<TbrbFiling[]>('/tbrb/filings').then(
      (filings) => this.set({ filings, filingsError: null }),
      (err) => this.set({ filingsError: messageOf(err) }),
    );
    const [fighters, classes] = await Promise.all([
      api<Fighter[]>('/fighters'),
      api<WeightClass[]>('/weight-classes'),
    ]);
    this.set({ fighters: byId(fighters), classes: byId(classes) });
    await filings;
  }

  // Any change to what would be read drops the preview: it no longer says
  // what filing would do. The form cannot change while a read or a filing
  // runs, so no answer arrives for inputs that are no longer there.
  //
  // The date follows the address until Erez types one (D187): an
  // archive.org address gives its capture's day, any other address takes a
  // suggested day away, and a date he empties is his to have filled again.
  setUrl(url: string) {
    this.set({ url, preview: null, ...this.dateFor(url) });
  }

  async read() {
    const { source, url, html: page, date } = this.state;
    const body = source === 'url' ? { date, url: url.trim() } : { date, html: page };
    await this.act('reading', async () => {
      const preview = await api<FilePreview>('/tbrb/snapshots/preview', json('POST', body));
      this.set({ preview, previewSource: source === 'url' ? url.trim() : null });
      this.#preview.value?.focus();
      return null;
    });
  }

  // A suggested date came from the address, which pasted HTML does not send.
  setSource(source: Source) {
    this.set({
      source,
      preview: null,
      ...(this.state.dateFromUrl && source === 'html' ? { date: '', dateFromUrl: false } : {}),
      ...(source === 'url' ? this.dateFor(this.state.url) : {}),
    });
  }

  dateFor(url: string): Partial<State> {
    return dateFromAddress(this.state, url);
  }

  async file() {
    const { preview, previewSource } = this.state;
    if (!preview) return;
    // The address goes with the page, for the log of filings (D188).
    const source = previewSource === null ? {} : { source: previewSource };
    await this.act('filing', async () => {
      const done = await api<FileReport>(
        '/tbrb/snapshots',
        json('POST', { date: preview.date, html: preview.html, ...source }),
      );
      // Ready for the next page: the address and the page go, the date with them.
      this.set({ preview: null, url: '', html: '', date: '', dateFromUrl: false });
      try {
        this.set({ filings: await api<TbrbFiling[]>('/tbrb/filings'), filingsError: null });
      } catch (err) {
        return `${filedText(done)} The list of filings could not be read again (${
          messageOf(err)
        }); reload the page to see it.`;
      }
      return filedText(done);
    });
  }

  async act(busy: 'reading' | 'filing', work: () => Promise<string | null>) {
    if (this.state.busy) return;
    this.set({ busy, said: null });
    let said: string | null;
    try {
      said = await work();
    } catch (err) {
      said = err instanceof ApiError ? err.message : messageOf(err);
    }
    this.set({ said, busy: null });
    if (said) this.#said.value?.focus();
  }

  view() {
    const { source, url, html: page, date, preview, said, busy } = this.state;
    const ready = date !== '' && (source === 'url' ? url.trim() !== '' : page.trim() !== '');
    return html`
      <div class="tbrb-page tbrb-history">
        <div class="tb-head">
          <h1>File a past list</h1>
          <p class="muted">
            A TBRB rankings page from the past, filed as if the daily run had read it on its
            date. <a href="/tbrb">TBRB names</a>
          </p>
        </div>
        <form class="th-form" @submit=${(e: Event) => {
          e.preventDefault();
          this.read();
        }}>
          <fieldset class="th-inputs" ?disabled=${busy !== null}>
          <fieldset class="th-source">
            <legend>The page</legend>
            <label><input type="radio" name="source" .checked=${source === 'url'} @change=${() =>
              this.setSource('url')}> An address</label>
            <label><input type="radio" name="source" .checked=${source === 'html'} @change=${() =>
              this.setSource('html')}> Pasted HTML</label>
          </fieldset>
          ${source === 'url'
            ? html`
              <label class="th-field">
                <span>Address <span class="muted">an archive.org capture of tbrb.org/rankings or /mens-rankings</span></span>
                <input type="url" .value=${url} placeholder="https://web.archive.org/web/…"
                  @input=${(
                    e: Event,
                  ) => this.setUrl((e.target as HTMLInputElement).value)}>
              </label>
            `
            : html`
              <label class="th-field">
                <span>The page's HTML <span class="muted">its source, whole</span></span>
                <textarea rows="6" .value=${page} @input=${(e: Event) =>
                  this.set({
                    html: (e.target as HTMLTextAreaElement).value,
                    preview: null,
                  })}></textarea>
              </label>
            `}
          <label class="th-field th-date">
            <span>Date <span class="muted">${this.state.dateFromUrl
              ? 'the day archive.org took it'
              : 'the day the list stood'}</span></span>
            <input type="date" .value=${date} @input=${(e: Event) =>
              this.set({
                date: (e.target as HTMLInputElement).value,
                dateFromUrl: false,
                preview: null,
              })}>
          </label>
          </fieldset>
          <div class="tb-actions">
            <button type="submit" ?disabled=${!ready || busy !== null}>
              ${busy === 'reading' ? 'Reading…' : 'Read the page'}
            </button>
            ${busy === 'reading' && source === 'url'
              ? html`<span class="muted">archive.org can take a minute.</span>`
              : nothing}
          </div>
        </form>
        <p class=${said ? 'tb-said' : 'tb-said is-empty'} role="status" tabindex="-1" ${ref(
          this.#said,
        )}>${said ?? nothing}</p>
        ${preview ? this.shown(preview) : nothing}
        ${this.filed()}
      </div>
    `;
  }

  // The pages filed, month by month across the gap, so the months not yet
  // walked show (D188).
  filed() {
    const { filings, filingsError } = this.state;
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

  shown(preview: FilePreview) {
    const { busy, classes } = this.state;
    return html`
      <section class="th-preview">
        <h2 tabindex="-1" ${ref(this.#preview)}>${dateText(preview.date)}</h2>
        <p>${previewText(preview)}</p>
        <div class="tb-actions">
          <button type="button" ?disabled=${busy !== null || !changes(preview)} @click=${() =>
            this.file()}>
            ${busy === 'filing' ? 'Filing…' : 'File these lists'}
          </button>
          <button type="button" class="tb-quiet" ?disabled=${busy !== null}
            @click=${() => this.set({ preview: null })}>Not this one</button>
        </div>
        <ul class="th-classes">
          ${preview.classes.map((c) =>
            html`
              <li>
                <details>
                  <summary>
                    <strong>${classes.get(c.weight_class_id)?.name ?? c.heading}</strong>
                    <span class="muted">${classText(c)}</span>
                  </summary>
                  <ol class="th-rows">
                    ${c.rows.map((r) => this.rowOf(r))}
                  </ol>
                </details>
              </li>
            `
          )}
        </ul>
      </section>
    `;
  }

  rowOf(r: FileReport['classes'][number]['rows'][number]) {
    const fighter = r.fighter_id === null ? undefined : this.state.fighters.get(r.fighter_id);
    return html`
      <li>
        <span class="th-rank">${r.rank === 0 ? 'C' : r.rank}</span>
        <span>${r.name}</span>
        <span class="muted">${fighter ? `→ ${fighterName(fighter)}` : 'not linked'}</span>
      </li>
    `;
  }
}

// The date as an address leaves it (D187): a typed date stays; otherwise
// an archive.org capture's day fills it and any other address empties it.
// A date Erez emptied counts as not typed.
export function dateFromAddress(
  current: { date: string; dateFromUrl: boolean },
  url: string,
): { date?: string; dateFromUrl?: boolean } {
  if (current.date !== '' && !current.dateFromUrl) return {};
  const taken = captureDate(url);
  return { date: taken ?? '', dateFromUrl: taken !== null };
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
  if (parts.length === 0) return 'the same as the lists before; nothing stored';
  return `${parts.join(', ')}, ${count(f.reread, 'bout rank')} changed`;
}

// Today on the browser's clock, as the server's today() reads the machine's.
function today(): string {
  const now = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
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

// Whether filing the page would change anything stored.
export function changes(report: FileReport): boolean {
  return report.classes.some((c) => c.stored || c.replaced || c.dropped);
}

// One class's line: what filing would do to it, then its champion.
export function classText(c: FileReport['classes'][number]): string {
  const what = c.stored
    ? c.replaced ? 'replaces this date’s list' : 'new'
    : c.replaced
    ? 'this date’s list goes; the same as the one before'
    : c.compared_with === null
    ? 'new'
    : `the same as ${dateText(c.compared_with)}`;
  const dropped = c.dropped ? `; the copy of ${dateText(c.dropped)} goes` : '';
  const champion = c.rows[0]?.rank === 0 ? `champion ${c.rows[0].name}` : 'title vacant';
  return `${what}${dropped} · ${champion}`;
}

// The preview's sentence: what filing would store, take away and change.
export function previewText(report: FileReport): string {
  const n = report.classes.length;
  if (!changes(report)) {
    return n === 1
      ? 'The list is the same as the one already standing on this date; filing it would change nothing.'
      : `All ${n} lists are the same as those already standing on this date; filing it would change nothing.`;
  }
  const rows = report.classes.flatMap((c) => c.rows);
  const unlinked = rows.filter((r) => r.fighter_id === null).length;
  return `${effects(report, 'would')} ${count(report.reread, 'bout rank')} would change. ` +
    `${unlinked} of ${rows.length} names link to no fighter.`;
}

// What filing did.
export function filedText(report: FileReport): string {
  return `Filed under ${dateText(report.date)}: ${effects(report, 'did')} ` +
    `${count(report.reread, 'bout rank')} changed.`;
}

// The lists stored, the lists of that date taken away and not replaced,
// the later copies gone, and the rest, which stand as they were.
function effects(report: FileReport, mood: 'would' | 'did'): string {
  const stored = report.classes.filter((c) => c.stored).length;
  const removed = report.classes.filter((c) => c.replaced && !c.stored).length;
  const dropped = report.classes.filter((c) => c.dropped).length;
  const same = report.classes.filter((c) => !c.stored && !c.replaced).length;
  const go = mood === 'would' ? 'would go' : 'gone';
  const parts = [
    `${count(stored, 'list')} ${mood === 'would' ? 'to store' : 'stored'}`,
    ...(removed > 0
      ? [`${count(removed, 'list')} of this date ${go}, the same as the one before`]
      : []),
    ...(dropped > 0 ? [`${count(dropped, 'later copy', 'later copies')} ${go}`] : []),
    ...(mood === 'would' && same > 0 ? [`${same} the same as the list before`] : []),
  ];
  return parts.join(', ') + ';';
}

function count(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}
