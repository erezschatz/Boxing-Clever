// `/venues`: every place an event was scored, filed by country, with the
// nights scored at each (task venues-page). Laid out as the fighters page is,
// and set in its look (its classes, under `.venues-page` for what differs):
// a country folds as a letter does there. Typing finds a venue by any part of
// it, as the event form does. Each venue opens its page (venue-page.ts);
// "Edit" fixes it with the venue form, as its page does, "Merge…" makes it
// one with the venue it duplicates, and "Delete", on a venue with no nights
// only, removes it.
import { api, type VenueWithNights } from './api.ts';
import { Component, html } from './component.ts';
import { findVenues } from './entry.ts';
import { nightCount, placeLines, venueCount } from './format.ts';
import { deleteVenue, VenueForm } from './venue-form.ts';
import { VenueMergeForm } from './venue-merge-form.ts';
import { foldingGroup, toggled } from './fold.ts';

type State = { venues: VenueWithNights[] | null; query: string; open: Set<string> };

export class VenuesPage extends Component<State> {
  constructor() {
    super({ venues: null, query: '', open: new Set() });
  }

  override async load() {
    this.set({ venues: await api<VenueWithNights[]>('/venues') });
  }

  // Read again even on Cancel, as the venue's page does after its form.
  async edit(venue: VenueWithNights) {
    await new VenueForm(venue).open();
    await this.load();
  }

  // Read again whatever the answer: a delete refused because an event came
  // there meanwhile leaves the row to lose its Delete.
  async delete(venue: VenueWithNights) {
    await deleteVenue(venue);
    await this.load();
  }

  // Read again whatever the answer: a merge closed with Escape after it was
  // done still happened.
  async merge(duplicate: VenueWithNights) {
    await new VenueMergeForm(duplicate, this.state.venues ?? []).open();
    await this.load();
  }

  toggle(country: string) {
    this.set({ open: toggled(this.state.open, country) });
  }

  view() {
    const { venues, query, open } = this.state;
    if (!venues) return html`<p class="muted">Loading…</p>`;
    const countries = byCountry(venues);
    const head = html`
      <div class="fl-head">
        <div>
          <h1>Venues</h1>
          ${venues.length > 0
            ? html`<p class="muted">${venueCount(venues.length)} in ${countries.size} ${
              countries
                  .size === 1
                ? 'country'
                : 'countries'
            }, filed by country</p>`
            : ''}
        </div>
        <label class="vl-find">
          <span class="visually-hidden">Find a venue</span>
          <input
            type="search"
            placeholder="Find a venue, city or country"
            autocomplete="off"
            .value=${query}
            @input=${(e: InputEvent) => this.set({ query: (e.target as HTMLInputElement).value })}
          >
        </label>
      </div>
    `;
    if (venues.length === 0) {
      return html`
        <div class="fighters-page venues-page">${head}<p class="muted">No venues yet.</p></div>
      `;
    }
    // Typing shows what it finds, every match, in place of the countries.
    if (query.trim()) {
      const found = findVenues(venues, query, Infinity);
      return html`
        <div class="fighters-page venues-page">
          ${head}
          ${found.length === 0
            ? html`<p class="muted">No venue matches “${query.trim()}”.</p>`
            : html`
              <p class="muted" role="status">${venueCount(found.length)} found</p>
              ${this.list(found, true)}
            `}
        </div>
      `;
    }
    return html`
      <div class="fighters-page venues-page">
        ${head}
        <div class="fl-letters">
          ${[...countries].map(([country, ofCountry]) =>
            this.country(country, ofCountry, open.has(country))
          )}
        </div>
      </div>
    `;
  }

  // A country, folding as a letter does on the fighters page (fold.ts).
  country(country: string, venues: VenueWithNights[], isOpen: boolean) {
    return foldingGroup({
      key: country,
      keyClass: 'vl-country',
      count: venueCount(venues.length),
      isOpen,
      toggle: () => this.toggle(country),
      list: () => this.list(venues, false),
    });
  }

  // A venue's row: its name large, the city and region (and the country,
  // in a search, where no country heads the list), the nights, Edit,
  // Merge… and, where it has no nights, Delete.
  list(venues: VenueWithNights[], withCountry: boolean) {
    return html`
      <ul class="fl-list">
        ${venues.map((venue) => {
          const where = withCountry
            ? placeLines(venue).where
            : [venue.city, venue.region].filter(Boolean).join(', ');
          return html`
            <li>
              <a href="/venues/${venue.id}">
                <span class="fl-last">${venue.name}</span>
                ${where ? html`<span class="fl-first">${where}</span>` : ''}
              </a>
              <span class="fl-record">${nightCount(venue.nights)}</span>
              <span class="fl-actions">
                <button type="button" class="fl-quiet" @click=${() =>
                  this.edit(venue)}>Edit</button>
                <button type="button" class="fl-quiet" @click=${() =>
                  this.merge(venue)}>Merge…</button>
                ${venue.nights === 0
                  ? html`<button type="button" class="fl-quiet" @click=${() =>
                    this.delete(venue)}>Delete</button>`
                  : ''}
              </span>
            </li>
          `;
        })}
      </ul>
    `;
  }
}

// The venues by country, countries in alphabetical order, and in each the
// venues by name, the word a row is read by, then city, letters compared as a person would, not as
// bytes. A venue with no country (one the migration left half empty, D118)
// is filed under "Country not recorded", last.
export function byCountry<V extends { country: string; city: string; name: string }>(
  venues: V[],
): Map<string, V[]> {
  const collator = new Intl.Collator('en', { sensitivity: 'base' });
  const none = 'Country not recorded';
  const sorted = [...venues].sort((x, y) =>
    (x.country ? 0 : 1) - (y.country ? 0 : 1) || collator.compare(x.country, y.country) ||
    collator.compare(x.name, y.name) || collator.compare(x.city, y.city)
  );
  const countries = new Map<string, V[]>();
  for (const venue of sorted) {
    const country = venue.country || none;
    countries.set(country, [...(countries.get(country) ?? []), venue]);
  }
  return countries;
}
