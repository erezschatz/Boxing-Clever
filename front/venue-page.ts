// `/venues/:id`: one venue and every night scored there, newest first, each
// with its card: who fought and how it ended (task venues-page). The date
// opens the event, a bout its scorecard. The venue is fixed here with the
// venue form, which fixes it on every event held there, and merged into the
// venue it duplicates; after a merge the page goes to the venue kept. A venue
// with no events can be deleted, and the page goes to the venues.
import { api, references, type VenueEvent, type VenueWithNights } from './api.ts';
import { Component, html, nothing } from './component.ts';
import { navigate } from './router.ts';
import { dateText, fighterName, nightCount, outcomeText, placeLines, plainName } from './format.ts';
import { deleteVenue, VenueForm } from './venue-form.ts';
import { VenueMergeForm } from './venue-merge-form.ts';

type References = Awaited<ReturnType<typeof references>>;
type Loaded = {
  venue: VenueWithNights;
  venues: VenueWithNights[];
  events: VenueEvent[];
  refs: References;
};
type State = { loaded: Loaded | null; missing: boolean };

export class VenuePage extends Component<State> {
  constructor(readonly id: number) {
    super({ loaded: null, missing: false });
  }

  // The venue comes from the list, which carries its nights. One merged away,
  // or an id that never was, is not in it, and the page says so; its events
  // are read only for a venue that is there, as asking for a missing one's is
  // a 404, which the router would show as a failure to load.
  override async load() {
    const venues = await api<VenueWithNights[]>('/venues');
    const venue = venues.find((v) => v.id === this.id);
    if (!venue) return this.set({ loaded: null, missing: true });
    const [events, refs] = await Promise.all([
      api<VenueEvent[]>(`/venues/${this.id}/events`),
      references(),
    ]);
    this.set({ loaded: { venue, venues, events, refs }, missing: false });
  }

  // Read again even on Cancel, as the event page does after its form.
  async edit(venue: VenueWithNights) {
    await new VenueForm(venue).open();
    await this.load();
  }

  // Deleted, the venues; refused or cancelled, the page read again, as an
  // event may have come there meanwhile.
  async delete(venue: VenueWithNights) {
    if (await deleteVenue(venue)) navigate('/venues');
    else await this.load();
  }

  // After a merge, the venue kept's page. A merge closed with Escape after it
  // was done answers nothing but still happened, so the page is read again,
  // and says the venue is gone.
  async merge(loaded: Loaded) {
    const done = await new VenueMergeForm(loaded.venue, loaded.venues).open();
    if (done) navigate(`/venues/${done.target.id}`);
    else await this.load();
  }

  view() {
    const loaded = this.state.loaded;
    if (this.state.missing) {
      return html`<p class="muted">There is no such venue. <a href="/venues">Venues</a></p>`;
    }
    if (!loaded) return html`<p class="muted">Loading…</p>`;
    const { venue, events, refs } = loaded;
    const { name, where } = placeLines(venue);
    return html`
      <div class="event-page venue-page">
        <div class="ec-head">
          <div class="ec-where">
            <p class="ec-date">
              <a href="/venues">Venues</a>
              <button type="button" class="ec-quiet" @click=${() => this.edit(venue)}>
                Edit venue
              </button>
              <button type="button" class="ec-quiet" @click=${() => this.merge(loaded)}>
                Merge…
              </button>
              ${venue.nights === 0
                ? html`
                  <button type="button" class="ec-quiet" @click=${() => this.delete(venue)}>
                    Delete
                  </button>
                `
                : nothing}
            </p>
            <h1>${name}</h1>
            ${where ? html`<p class="ec-place">${where}</p>` : nothing}
          </div>
          <div class="ec-tally">
            <p class="muted"><strong>${nightCount(venue.nights)}</strong> scored here</p>
          </div>
        </div>
        ${events.length === 0
          ? html`<p class="muted">No events here.</p>`
          : html`<ol class="vp-nights">${events.map((event) => this.night(event, refs))}</ol>`}
      </div>
    `;
  }

  // A night: its date, opening the event, and its card, each bout opening
  // its scorecard: the two names, and how it ended once it has a result.
  night(event: VenueEvent, refs: References) {
    return html`
      <li>
        <h2><a href="/events/${event.id}">${dateText(event.date)}</a></h2>
        ${event.bouts.length === 0 ? html`<p class="muted">No bouts on this card.</p>` : html`
          <ul class="vp-card">
            ${event.bouts.map((bout) => {
              const a = refs.fighters.get(bout.fighter_a_id);
              const b = refs.fighters.get(bout.fighter_b_id);
              const nameA = a ? plainName(a) : `fighter ${bout.fighter_a_id}`;
              const nameB = b ? plainName(b) : `fighter ${bout.fighter_b_id}`;
              const outcome = outcomeText(bout, nameA, nameB);
              return html`
                <li>
                  <a href="/bouts/${bout.id}" aria-label=${`${a ? fighterName(a) : nameA} vs ${
                    b ? fighterName(b) : nameB
                  }`}>${nameA} <span class="muted">vs</span> ${nameB}</a>
                  ${outcome ? html`<span class="vp-result">${outcome}</span>` : html`
                    <span
                      class="vp-result muted"
                    >Not scored</span>
                  `}
                </li>
              `;
            })}
          </ul>
        `}
      </li>
    `;
  }
}
