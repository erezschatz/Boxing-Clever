// The venues pages (task venues-page): the list filed by country, a search
// that shows every match, the nights, and what the merge dialog says it will
// do and did. The templates are not tested (SPEC Testing); they are checked
// in the browser.
import { deepStrictEqual, strictEqual as assertEquals } from 'node:assert/strict';
import type { VenueMergePreview, VenueWithNights } from '../../front/api.ts';
import { findVenues } from '../../front/entry.ts';
import { countOf, fighterCount, nightCount, venueCount } from '../../front/format.ts';
import { toggled } from '../../front/fold.ts';
import { mergeLines } from '../../front/venue-merge-form.ts';
import { byCountry } from '../../front/venues-page.ts';

let next = 0;
const venue = (name: string, city: string, country: string, nights = 1): VenueWithNights => ({
  id: ++next,
  name,
  city,
  region: null,
  country,
  nights,
});

Deno.test('the venues are filed by country, alphabetically, and by name then city in each', () => {
  const venues = [
    venue('Wembley Arena', 'London', 'UK'),
    venue('T-Mobile Arena', 'Las Vegas', 'USA'),
    venue('Manchester Arena', 'Manchester', 'England'),
    venue('O2 Arena', 'London', 'UK'),
    venue('AO Arena', 'Manchester', 'UK'),
    venue('Bell Centre', 'Montréal', 'Canada'),
    venue('Civic Center', 'Hartford', 'UK'),
    venue('Civic Center', 'Biloxi', 'UK'),
  ];
  const filed = byCountry(venues);
  deepStrictEqual([...filed.keys()], ['Canada', 'England', 'UK', 'USA']);
  deepStrictEqual(filed.get('UK')!.map((v) => `${v.name} ${v.city}`), [
    'AO Arena Manchester',
    'Civic Center Biloxi',
    'Civic Center Hartford',
    'O2 Arena London',
    'Wembley Arena London',
  ]);
});

Deno.test('a venue with no country is filed last, under "Country not recorded"', () => {
  const filed = byCountry([
    venue('Somewhere', 'Riyadh', ''),
    venue('Bell Centre', 'Montréal', 'Canada'),
  ]);
  deepStrictEqual([...filed.keys()], ['Canada', 'Country not recorded']);
});

Deno.test('the search shows every venue that matches, not the first eight', () => {
  const many = Array.from({ length: 12 }, (_, i) => venue(`Arena ${i + 1}`, 'London', 'UK'));
  assertEquals(findVenues(many, 'london', Infinity).length, 12);
  assertEquals(findVenues(many, 'london').length, 8); // the event form's list, as before
});

Deno.test('a count in words takes the noun, and its plural where it is not an "s"', () => {
  deepStrictEqual([countOf(1, 'bout'), countOf(5, 'bout'), countOf(0, 'event')], [
    '1 bout',
    '5 bouts',
    '0 events',
  ]);
  assertEquals(countOf(2, 'alias', 'aliases'), '2 aliases');
  assertEquals(fighterCount(48), '48 fighters'); // the fighters page's, as before
});

Deno.test('a folding heading opens when folded and folds when open, the others as they were', () => {
  const open = new Set(['UK']);
  deepStrictEqual([...toggled(open, 'USA')].sort(), ['UK', 'USA']);
  deepStrictEqual([...toggled(open, 'UK')], []);
  deepStrictEqual([...open], ['UK']); // a new set; the page's own is not changed
});

Deno.test('nights and venues are counted in words', () => {
  deepStrictEqual([nightCount(0), nightCount(1), nightCount(12)], [
    '0 nights',
    '1 night',
    '12 nights',
  ]);
  deepStrictEqual([venueCount(1), venueCount(227)], ['1 venue', '227 venues']);
});

const manchester = (country: string, nights: number) => ({
  id: country === 'UK' ? 1 : 2,
  name: 'Manchester Arena',
  city: 'Manchester',
  region: null,
  country,
  nights,
});

Deno.test('the merge dialog says which events move and which nights become one, before and after', () => {
  const preview: VenueMergePreview = {
    duplicate: manchester('England', 3),
    target: manchester('UK', 4),
    moved: 2,
    combined: [{ date: '2021-12-18', event_id: 7, bouts: 5 }],
  };
  deepStrictEqual(mergeLines(preview, false), [
    '2 events move to Manchester Arena.',
    "18 Dec 2021: both venues have an event that night, so they become one; 5 bouts join the card of Manchester Arena's.",
    'Manchester Arena, Manchester, England will be deleted; Manchester Arena will have 6 nights.',
  ]);
  deepStrictEqual(mergeLines(preview, true), [
    '2 events moved to Manchester Arena.',
    "18 Dec 2021: both venues have an event that night, so they are one; 5 bouts joined the card of Manchester Arena's.",
    'Manchester Arena, Manchester, England is deleted; Manchester Arena now has 6 nights.',
  ]);
});

Deno.test('a venue with no events merges with nothing to move, and says so', () => {
  const preview: VenueMergePreview = {
    duplicate: manchester('England', 0),
    target: manchester('UK', 4),
    moved: 0,
    combined: [],
  };
  deepStrictEqual(mergeLines(preview, false), [
    'Manchester Arena has no events.',
    'Manchester Arena, Manchester, England will be deleted; Manchester Arena will have 4 nights.',
  ]);
});
