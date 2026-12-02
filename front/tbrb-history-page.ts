// `/tbrb/history`: a past TBRB page filed under its date (TBRB.md, "History
// tool"; task 13). Erez gives an archive.org capture's address, or pastes the
// page, and its date; "Read the page" shows what filing it would do, class by
// class, with nothing stored (D183); "File these lists" files exactly the
// page shown. A capture's address names the day it was taken, which the date
// takes if he has not given one; the date is his to change (D185). The
// board's own text archive is the third source: a month chosen from it is
// shown as text he can correct before it is read (D190).
import {
  api,
  ApiError,
  type ArchiveMonthView,
  byId,
  type Fighter,
  type FilePreview,
  type FileReport,
  json,
  type StoredDay,
  type TbrbFiling,
  type WeightClass,
} from './api.ts';
import { Component, createRef, html, nothing, ref } from './component.ts';
import { dateText, fighterName } from './format.ts';
import { messageOf } from './router.ts';
import { archiveLabel, archiveSummary } from './tbrb-archive.ts';
import { dateFromAddress, dateOnSwitch } from './tbrb-dates.ts';
import { filedList } from './tbrb-filings.ts';
import { changes, classText, filedText, previewText } from './tbrb-preview.ts';

type Source = 'url' | 'html' | 'archive';

type State = {
  source: Source;
  url: string;
  html: string;
  date: string;
  dateFilled: boolean; // the date was filled in from the source, not typed
  preview: FilePreview | null;
  // What "File these lists" sends: the page the preview read, with the
  // address it came from (D188), or the month's text as read (D190).
  fileBody: Record<string, unknown> | null;
  archive: ArchiveMonthView[] | null; // the board's text archive, once read
  archiveError: string | null; // why it could not be read
  month: number | null; // the archive month chosen, by its place
  text: string; // that month's text, as Erez has it
  filings: TbrbFiling[] | null; // every page filed (D188); null until read
  stored: StoredDay[] | null; // every day lists were stored; null until read
  filingsError: string | null; // why the filings or the days could not be read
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
      dateFilled: false,
      preview: null,
      fileBody: null,
      archive: null,
      archiveError: null,
      month: null,
      text: '',
      filings: null,
      stored: null,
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
    const filings = this.readFiled().then(
      (filed) => this.set({ ...filed, filingsError: null }),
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
    const { source, url, html: page, date, text } = this.state;
    const body = source === 'url'
      ? { date, url: url.trim() }
      : source === 'html'
      ? { date, html: page }
      : { date, text, month: this.state.archive![this.state.month!].title, edited: this.edited() };
    await this.act('reading', async () => {
      const preview = await api<FilePreview>('/tbrb/snapshots/preview', json('POST', body));
      const fileBody = preview.html === null
        ? body
        : { date, html: preview.html, ...(source === 'url' ? { source: url.trim() } : {}) };
      this.set({ preview, fileBody });
      this.#preview.value?.focus();
      return null;
    });
  }

  // The pages filed and the days lists were stored, for "Filed".
  async readFiled(): Promise<{ filings: TbrbFiling[]; stored: StoredDay[] }> {
    const [filings, stored] = await Promise.all([
      api<TbrbFiling[]>('/tbrb/filings'),
      api<StoredDay[]>('/tbrb/dates'),
    ]);
    return { filings, stored };
  }

  // A filled-in day follows the source; a typed one stays (tbrb-dates.ts).
  setSource(source: Source) {
    const { archive, month, url } = this.state;
    const to = source === 'url'
      ? { source, url }
      : source === 'html'
      ? { source }
      : { source, monthDate: archive && month !== null ? archive[month].date : null };
    this.set({ source, preview: null, ...dateOnSwitch(this.state, to) });
    if (source === 'archive' && !archive) this.loadArchive();
  }

  async loadArchive() {
    this.set({ archiveError: null });
    try {
      this.set({ archive: await api<ArchiveMonthView[]>('/tbrb/archive') });
    } catch (err) {
      this.set({ archiveError: err instanceof ApiError ? err.message : messageOf(err) });
    }
  }

  // Choosing a month puts its text in the box and its day in the date.
  chooseMonth(index: number | null) {
    const m = index === null ? null : this.state.archive![index];
    this.set({
      month: index,
      text: m?.text ?? '',
      date: m?.date ?? '',
      dateFilled: Boolean(m?.date),
      preview: null,
    });
  }

  // Whether the month's text in the box is Erez's correction of the board's.
  edited(): boolean {
    const { archive, month, text } = this.state;
    return archive !== null && month !== null && text !== archive[month].text;
  }

  dateFor(url: string): Partial<State> {
    return dateFromAddress(this.state, url);
  }

  async file() {
    const { preview, fileBody } = this.state;
    if (!preview || !fileBody) return;
    await this.act('filing', async () => {
      const done = await api<FileReport>('/tbrb/snapshots', json('POST', fileBody));
      // Ready for the next page: the address, the page or the month go, the
      // date with them.
      this.set({
        preview: null,
        fileBody: null,
        url: '',
        html: '',
        date: '',
        dateFilled: false,
        month: null,
        text: '',
      });
      try {
        this.set({ ...(await this.readFiled()), filingsError: null });
      } catch (err) {
        return `${filedText(done)} The list of months filed and stored could not be read again (${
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
    const given = source === 'url' ? url : source === 'html' ? page : this.state.text;
    const ready = date !== '' && given.trim() !== '';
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
            <label><input type="radio" name="source" .checked=${source ===
              'archive'} @change=${() =>
              this.setSource('archive')}> TBRB's archive, 2012–2023</label>
          </fieldset>
          ${source === 'archive' ? this.archivePicker() : source === 'url'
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
            <span>Date <span class="muted">${!this.state.dateFilled
              ? 'the day the list stood'
              : source === 'archive'
              ? 'the day the board dated it'
              : 'the day archive.org took it'}</span></span>
            <input type="date" .value=${date} @input=${(e: Event) =>
              this.set({
                date: (e.target as HTMLInputElement).value,
                dateFilled: false,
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
        ${filedList(this.state.filings, this.state.stored, this.state.filingsError)}
      </div>
    `;
  }

  // The month picker and the month's text, which Erez can correct where the
  // board misprinted it; what is read and filed is the text in the box.
  archivePicker() {
    const { archive, archiveError, month, text, filings } = this.state;
    if (archiveError) {
      return html`<p class="muted">TBRB's archive could not be read (${archiveError}).
        <button type="button" class="tb-quiet" @click=${() =>
        this.loadArchive()}>Try again</button></p>`;
    }
    if (!archive) return html`<p class="muted">Reading TBRB's archive…</p>`;
    const chosen = month === null ? null : archive[month];
    const edited = this.edited();
    return html`
      <label class="th-field">
        <span>Month <span class="muted">${archiveSummary(archive, filings)}</span></span>
        <select @change=${(e: Event) => {
          const value = (e.target as HTMLSelectElement).value;
          this.chooseMonth(value === '' ? null : Number(value));
        }}>
          <option value="" ?selected=${month === null}>Choose a month…</option>
          ${archive.map((m, i) =>
            html`<option value=${i} ?selected=${month === i}>${archiveLabel(m, filings)}</option>`
          )}
        </select>
      </label>
      ${chosen?.error && !edited
        ? html`
          <p
            class="th-refused">As the board wrote it, this month cannot be read: ${chosen
              .error}. Correct it below and read it again.</p>
        `
        : nothing}
      ${chosen
        ? html`
          <label class="th-field">
            <span>The month <span class="muted">${edited
              ? 'corrected by you'
              : 'as the board wrote it'}</span></span>
            <textarea rows="12" .value=${text} @input=${(e: Event) =>
              this.set({
                text: (e.target as HTMLTextAreaElement).value,
                preview: null,
              })}></textarea>
          </label>
        `
        : nothing}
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
            @click=${() => this.set({ preview: null, fileBody: null })}>Not this one</button>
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
