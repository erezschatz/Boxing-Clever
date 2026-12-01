// `/tbrb`: the names on the stored TBRB lists that link to no fighter, for
// Erez to link once (TBRB.md; task 12, D14). Each shows where it last stood
// and the fighters it may be, the exact name first, then close spellings
// (D173); a click links, nothing links without one. Another fighter can be
// found by typing. A name that is no fighter of his is hidden: it leaves the
// list, keeps its rankings, and waits under "Hidden" to be shown again or
// linked when he watches that boxer later (D172).
import {
  api,
  ApiError,
  byId,
  type Fighter,
  json,
  type LinkDone,
  type TbrbName,
  type WeightClass,
} from './api.ts';
import { Component, createRef, html, nothing, ref } from './component.ts';
import { findFighters } from './entry.ts';
import { dateText, fighterName, rankText, recordText } from './format.ts';
import { messageOf } from './router.ts';

type State = {
  names: TbrbName[] | null;
  fighters: Map<number, Fighter>;
  classes: Map<number, WeightClass>;
  filter: string;
  picking: string | null; // the name whose "another fighter" search is open
  query: string;
  said: string | null; // what the last link or hide did, or why it failed
  busy: boolean;
};

// What a write did, and how the list stands after it if it cannot be read
// again: a linked name is gone from it, a hidden one moved.
type Done = { said: string; after: (names: TbrbName[]) => TbrbName[] };

export class TbrbPage extends Component<State> {
  // The message after a write takes the focus, so a row that went with the
  // write does not leave it on the page's body; the picker's search box
  // takes it when the picker opens (SPEC Front end: focus through ref()).
  #said = createRef<HTMLParagraphElement>();
  #search = createRef<HTMLInputElement>();

  constructor() {
    super({
      names: null,
      fighters: new Map(),
      classes: new Map(),
      filter: '',
      picking: null,
      query: '',
      said: null,
      busy: false,
    });
  }

  override async load() {
    const [names, fighters, classes] = await Promise.all([
      api<TbrbName[]>('/tbrb/names'),
      api<Fighter[]>('/fighters'),
      api<WeightClass[]>('/weight-classes'),
    ]);
    this.set({ names, fighters: byId(fighters), classes: byId(classes) });
  }

  async link(name: string, fighter: Fighter) {
    await this.act(async () => {
      const done = await api<LinkDone>(
        '/tbrb/names/link',
        json('POST', { name, fighter_id: fighter.id }),
      );
      return {
        said: linkedText(done, fighter),
        after: (names) => afterLink(names, name),
      };
    });
  }

  async hide(name: string, hidden: boolean) {
    await this.act(async () => {
      await api('/tbrb/names/hidden', json('PUT', { name, hidden }));
      return {
        said: hidden ? `“${name}” hidden.` : `“${name}” shown again.`,
        after: (names) => afterHide(names, name, hidden),
      };
    });
  }

  // One write at a time; the list is read again after it, whatever it did.
  // The message is emptied while the write runs, so the next one is read
  // out even when it is the same words. If the list cannot be read again,
  // the message says so, and the list is changed as the write changed it,
  // so a name just linked is not offered again.
  async act(write: () => Promise<Done>) {
    if (this.state.busy) return;
    this.set({ busy: true, said: null });
    let done: Done | null = null;
    let said: string;
    try {
      done = await write();
      said = done.said;
    } catch (err) {
      said = err instanceof ApiError ? err.message : messageOf(err);
    }
    this.set({ picking: null, query: '' });
    try {
      await this.load();
    } catch (err) {
      said += ` The list could not be read again (${messageOf(err)}); reload the page to see it.`;
      if (done && this.state.names) this.set({ names: done.after(this.state.names) });
    } finally {
      this.set({ said, busy: false });
      this.#said.value?.focus();
    }
  }

  togglePicker(name: string) {
    const opening = this.state.picking !== name;
    this.set({ picking: opening ? name : null, query: '' });
    // set() renders at once, so the box is there to take the caret.
    if (opening) this.#search.value?.focus();
  }

  view() {
    const { names, filter, said } = this.state;
    if (!names) return html`<p class="muted">Loading…</p>`;
    const open = toLink(names, filter);
    const hidden = hiddenNames(names, filter);
    return html`
      <div class="tbrb-page">
        <div class="tb-head">
          <h1>TBRB names</h1>
          <p class="muted">${headText(names)} <a href="/tbrb/history">File a past list</a></p>
        </div>
        ${names.length > 0
          ? html`
            <label class="tb-filter">
              <span>Find a name</span>
              <input type="search" .value=${filter} @input=${(e: Event) =>
                this.set({ filter: (e.target as HTMLInputElement).value })}>
            </label>
          `
          : nothing}
        <p class=${said ? 'tb-said' : 'tb-said is-empty'} role="status" tabindex="-1" ${ref(
          this.#said,
        )}>${said ?? nothing}</p>
        <section>
          <h2>To link <span class="muted">${open.length}</span></h2>
          ${open.length === 0
            ? html`<p class="muted">${filter ? 'No name to link matches.' : 'Nothing to link.'}</p>`
            : html`<ul class="tb-list">${open.map((n) => this.row(n))}</ul>`}
        </section>
        ${hidden.length > 0
          ? html`
            <details class="tb-hidden">
              <summary>Hidden <span class="muted">${hidden
                .length}, not fighters of yours</span></summary>
              <ul class="tb-list">${hidden.map((n) => this.row(n))}</ul>
            </details>
          `
          : nothing}
      </div>
    `;
  }

  row(n: TbrbName) {
    const { fighters, classes, picking, busy } = this.state;
    const suggested = n.suggestions
      .map((s) => ({ ...s, fighter: fighters.get(s.fighter_id) }))
      .filter((s): s is typeof s & { fighter: Fighter } => s.fighter !== undefined);
    return html`
      <li>
        <div class="tb-name">
          <strong>${n.name}</strong>
          <span class="muted">${standingText(n, classes)}</span>
        </div>
        <div class="tb-actions">
          ${suggested.map((s) =>
            html`
              <button type="button" class="tb-suggest" ?disabled=${busy} @click=${() =>
                this.link(n.name, s.fighter)}>
                Link to ${fighterName(s.fighter)}
                <span class="muted">${s.exact ? 'same name' : 'close'} · ${recordText(
                  s.fighter,
                )}</span>
              </button>
            `
          )}
          <button type="button" class="tb-quiet" aria-expanded=${picking ===
            n.name} ?disabled=${busy}
            @click=${() => this.togglePicker(n.name)}>
            ${suggested.length > 0 ? 'Another fighter…' : 'Link to a fighter…'}
          </button>
          <button type="button" class="tb-quiet" ?disabled=${busy} @click=${() =>
            this.hide(n.name, !n.hidden)}>${n.hidden ? 'Show again' : 'Not mine'}</button>
        </div>
        ${picking === n.name ? this.picker(n.name) : nothing}
      </li>
    `;
  }

  // Typing finds fighters as the bout form does (entry.ts); a click links.
  picker(name: string) {
    const { fighters, query, busy } = this.state;
    const found = findFighters([...fighters.values()], query);
    return html`
      <div class="tb-picker">
        <label>
          <span>Fighter</span>
          <input type="search" ${ref(this.#search)} .value=${query} @input=${(e: Event) =>
            this.set({ query: (e.target as HTMLInputElement).value })}>
        </label>
        ${query.trim() && found.length === 0
          ? html`<p class="muted">No fighter matches.</p>`
          : nothing}
        <ul>
          ${found.map((f) =>
            html`
              <li>
                <button type="button" ?disabled=${busy} @click=${() => this.link(name, f)}>
                  ${fighterName(f)} <span class="muted">${recordText(f)}</span>
                </button>
              </li>
            `
          )}
        </ul>
      </div>
    `;
  }
}

// The names still to link, those with a suggestion first (a click away),
// then the rest, each group by name as a person sorts.
export function toLink(names: TbrbName[], filter: string): TbrbName[] {
  const shown = names.filter((n) => !n.hidden && matches(n.name, filter));
  return shown.sort((x, y) =>
    Number(y.suggestions.length > 0) - Number(x.suggestions.length > 0) ||
    COLLATOR.compare(x.name, y.name)
  );
}

export function hiddenNames(names: TbrbName[], filter: string): TbrbName[] {
  return names.filter((n) => n.hidden && matches(n.name, filter))
    .sort((x, y) => COLLATOR.compare(x.name, y.name));
}

// Where the name last stood: "Heavyweight · TBRB champion · 28 Nov 2026".
export function standingText(n: TbrbName, classes: Map<number, WeightClass>): string {
  const cls = classes.get(n.weight_class_id)?.name ?? `class ${n.weight_class_id}`;
  return `${cls} · ${rankText(n.rank)} · ${dateText(n.snapshot_date)}`;
}

export function headText(names: TbrbName[]): string {
  const open = names.filter((n) => !n.hidden).length;
  if (names.length === 0) return 'No TBRB lists are stored yet.';
  if (open === 0) return 'Every name on the TBRB lists is linked or hidden.';
  return `${open} ${open === 1 ? 'name' : 'names'} on the TBRB lists ${
    open === 1 ? 'links' : 'link'
  } to no fighter yet.`;
}

export function linkedText(done: LinkDone, fighter: Fighter): string {
  const rows = done.rows === 1 ? '1 ranking' : `${done.rows} rankings`;
  const bouts = done.reread === 0
    ? 'no bout’s rank changed'
    : done.reread === 1
    ? '1 bout’s rank read again'
    : `${done.reread} bouts’ ranks read again`;
  return `“${done.name}” is now ${fighterName(fighter)}: ${rows}, ${bouts}.`;
}

// The list as a write left it, for when it cannot be read again: a linked
// name is no longer unlinked; a hidden or shown one has moved.
export function afterLink(names: TbrbName[], name: string): TbrbName[] {
  return names.filter((n) => n.name !== name);
}

export function afterHide(names: TbrbName[], name: string, hidden: boolean): TbrbName[] {
  return names.map((n) => (n.name === name ? { ...n, hidden } : n));
}

const COLLATOR = new Intl.Collator('en', { sensitivity: 'base' });

function matches(name: string, filter: string): boolean {
  const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  return fold(filter).split(/\s+/).filter(Boolean).every((w) => fold(name).includes(w));
}
