// Merging a venue into the one it duplicates, from the venues page or a
// venue's page (task venues-page): one place written two ways ("Manchester
// Arena, UK" and "…, England") made one. Pick the venue to keep, see what
// moves and which nights become one first, approve, and be told what was
// done. Answers what was done, or null if nothing was.
import { api, json, type VenueMergePreview, type VenueWithNights } from './api.ts';
import { html, nothing } from './component.ts';
import { DialogForm, type DialogState, FRESH } from './dialog.ts';
import { findVenues } from './entry.ts';
import { countOf, dateText, nightCount, venueText } from './format.ts';

type Step =
  | { kind: 'pick'; query: string }
  | { kind: 'approve'; target: VenueWithNights; preview: VenueMergePreview }
  | { kind: 'done'; what: VenueMergePreview };
type State = DialogState & { step: Step };

export class VenueMergeForm extends DialogForm<State, VenueMergePreview> {
  constructor(readonly duplicate: VenueWithNights, readonly venues: VenueWithNights[]) {
    super({ ...FRESH, step: { kind: 'pick', query: '' } });
  }

  title() {
    return this.state.step.kind === 'done' ? 'Merged' : `Merge ${this.duplicate.name} into…`;
  }

  body() {
    const step = this.state.step;
    switch (step.kind) {
      case 'pick': {
        const found = findVenues(this.venues, step.query)
          .filter((v) => v.id !== this.duplicate.id);
        return html`
          <p class="muted">
            ${venueText(this.duplicate)} is the duplicate: its events move to the venue you pick,
            and it is deleted.
          </p>
          <label>The venue to keep
            <input
              placeholder="Type the venue, city or country"
              autocomplete="off"
              .value=${step.query}
              @input=${(e: InputEvent) =>
                this.set({ step: { kind: 'pick', query: (e.target as HTMLInputElement).value } })}
            >
          </label>
          <ul class="found">
            ${found.map((v) =>
              html`
                <li>
                  <button type="button" class="pick" ?disabled=${this.state.busy} @click=${() =>
                    this.preview(v)}>
                    ${v.name} <span class="record">${venueText({ ...v, name: '' })} · ${nightCount(
                      v.nights,
                    )}</span>
                  </button>
                </li>
              `
            )}
          </ul>
        `;
      }
      case 'approve':
        return html`
          <p>Merging <strong>${venueText(step.preview.duplicate)}</strong> into
            <strong>${venueText(step.preview.target)}</strong>:</p>
          ${this.summary(step.preview, false)}
          <p>Nothing changes until you approve.</p>
        `;
      case 'done':
        return html`
          <p><strong>${venueText(step.what.duplicate)}</strong> is merged into
            <strong>${venueText(step.what.target)}</strong>.</p>
          ${this.summary(step.what, true)}
        `;
    }
  }

  summary(p: VenueMergePreview, done: boolean) {
    return html`
      <ul>${mergeLines(p, done).map((line) => html`<li>${line}</li>`)}</ul>
    `;
  }

  async preview(target: VenueWithNights) {
    const preview = await this.attempt(() =>
      api<VenueMergePreview>(`/venues/${this.duplicate.id}/merge/${target.id}`)
    );
    if (preview) this.set({ step: { kind: 'approve', target, preview } });
  }

  async approve(target: VenueWithNights) {
    const what = await this.attempt(() =>
      api<VenueMergePreview>(
        `/venues/${this.duplicate.id}/merge/${target.id}`,
        json('POST'),
      )
    );
    if (what) this.set({ step: { kind: 'done', what } });
  }

  override cancellable() {
    return this.state.step.kind !== 'done';
  }

  override actions() {
    const step = this.state.step;
    switch (step.kind) {
      case 'pick':
        return nothing;
      case 'approve':
        return html`
          <button type="button" ?disabled=${this.state.busy} @click=${() =>
            this.approve(step.target)}>Merge</button>
          <button type="button" class="quiet" @click=${() =>
            this.set({ step: { kind: 'pick', query: '' } })}>Pick another</button>
        `;
      case 'done':
        return html`<button type="button" @click=${() => this.done(step.what)}>Close</button>`;
    }
  }
}

// What a merge does, or did, line by line: the events that move as they are,
// each night that becomes one with the bouts joining its card, and the
// duplicate going.
export function mergeLines(p: VenueMergePreview, done: boolean): string[] {
  const lines: string[] = [];
  if (p.moved > 0) {
    lines.push(`${countOf(p.moved, 'event')} ${done ? 'moved' : 'move'} to ${p.target.name}.`);
  }
  for (const night of p.combined) {
    lines.push(
      `${dateText(night.date)}: both venues have an event that night, so ${
        done ? 'they are' : 'they become'
      } one; ${countOf(night.bouts, 'bout')} ${
        done ? 'joined' : 'join'
      } the card of ${p.target.name}'s.`,
    );
  }
  if (lines.length === 0) lines.push(`${p.duplicate.name} has no events.`);
  lines.push(
    `${venueText(p.duplicate)} ${done ? 'is' : 'will be'} deleted; ${p.target.name} ${
      done ? 'now has' : 'will have'
    } ${nightCount(p.target.nights + p.moved)}.`,
  );
  return lines;
}
