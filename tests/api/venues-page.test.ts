// Tier 2 and 3: the venues page's API (task venues-page). The list's nights,
// a venue's events with their cards, and a merge: what it says it will do,
// and what it leaves in the database, the same night written at two venues
// becoming one event among it.
import { deepStrictEqual, strictEqual as assertEquals } from 'node:assert/strict';
import { type Api, finalise, fury, HEAVYWEIGHT, recordOf, testApi, usyk } from '../helpers/api.ts';
import { getEvent } from '../../server/db/event.ts';
import { getVenue } from '../../server/db/venue.ts';
import { listBoutsForEvent } from '../../server/db/bout.ts';

const manchesterUk = { name: 'Manchester Arena', city: 'Manchester', region: null, country: 'UK' };
const manchesterEngland = { ...manchesterUk, country: 'England' };
const wembley = { name: 'Wembley Arena', city: 'London', region: null, country: 'UK' };

async function venue(api: Api, fields: typeof manchesterUk): Promise<number> {
  return (await api.call('POST', '/api/venues', fields)).json.id;
}

async function event(api: Api, venueId: number, date: string): Promise<number> {
  return (await api.call('POST', '/api/events', { date, venue_id: venueId })).json.id;
}

let fighterNo = 0;
// A bout between two new fighters on an event's card; answers its id.
async function bout(api: Api, eventId: number): Promise<number> {
  fighterNo += 1;
  const a = (await api.call('POST', '/api/fighters', { ...usyk, last_name: `A${fighterNo}` }))
    .json;
  const b = (await api.call('POST', '/api/fighters', { ...fury, last_name: `B${fighterNo}` })).json;
  return (await api.call('POST', '/api/bouts', {
    event_id: eventId,
    weight_class_id: HEAVYWEIGHT,
    scheduled_rounds: 12,
    fighter_a_id: a.id,
    fighter_b_id: b.id,
  })).json.id;
}

const cardOf = (api: Api, eventId: number) => listBoutsForEvent(api.db, eventId).map((b) => b.id);

Deno.test('GET /api/venues gives each venue the nights scored there', async () => {
  const api = testApi();
  const uk = await venue(api, manchesterUk);
  const london = await venue(api, wembley);
  await event(api, uk, '2021-12-18');
  await event(api, uk, '2022-05-21');
  const { json: list } = await api.call('GET', '/api/venues');
  const nights = Object.fromEntries(
    list.map((v: { id: number; nights: number }) => [v.id, v.nights]),
  );
  deepStrictEqual(nights, { [uk]: 2, [london]: 0 });
  // A single venue answers as before, with no count.
  deepStrictEqual((await api.call('GET', `/api/venues/${uk}`)).json, { id: uk, ...manchesterUk });
});

Deno.test("GET /api/venues/:id/events gives the venue's events, newest first, each with its card", async () => {
  const api = testApi();
  const uk = await venue(api, manchesterUk);
  const older = await event(api, uk, '2021-12-18');
  const newer = await event(api, uk, '2022-05-21');
  const first = await bout(api, older);
  const second = await bout(api, older);
  await event(api, await venue(api, wembley), '2022-01-01'); // elsewhere: not listed
  const { status, json } = await api.call('GET', `/api/venues/${uk}/events`);
  assertEquals(status, 200);
  deepStrictEqual(json.map((e: { id: number }) => e.id), [newer, older]);
  // Each as GET /events/:id answers it, with its card as GET /events/:id/bouts does.
  const { bouts, ...asEvent } = json[1];
  deepStrictEqual(asEvent, (await api.call('GET', `/api/events/${older}`)).json);
  deepStrictEqual(bouts, (await api.call('GET', `/api/events/${older}/bouts`)).json);
  deepStrictEqual(bouts.map((b: { id: number }) => b.id), [first, second]);
  deepStrictEqual(json[0].bouts, []);
  assertEquals((await api.call('GET', '/api/venues/999/events')).status, 404);
});

Deno.test("a merge moves the duplicate's events to the venue kept, and the duplicate is gone", async () => {
  const api = testApi();
  const kept = await venue(api, manchesterUk);
  const dup = await venue(api, manchesterEngland);
  const keptNight = await event(api, kept, '2022-05-21');
  const dupNight = await event(api, dup, '2021-12-18');
  const dupBout = await bout(api, dupNight);

  const preview = await api.call('GET', `/api/venues/${dup}/merge/${kept}`);
  assertEquals(preview.status, 200);
  deepStrictEqual(preview.json, {
    duplicate: { id: dup, ...manchesterEngland, nights: 1 },
    target: { id: kept, ...manchesterUk, nights: 1 },
    moved: 1,
    combined: [],
  });
  // The preview changes nothing.
  assertEquals(getEvent(api.db, dupNight)!.venue_id, dup);

  const done = await api.call('POST', `/api/venues/${dup}/merge/${kept}`);
  assertEquals(done.status, 200);
  deepStrictEqual(done.json, preview.json);
  assertEquals(getVenue(api.db, dup), undefined);
  assertEquals(getEvent(api.db, dupNight)!.venue_id, kept);
  assertEquals(getEvent(api.db, keptNight)!.venue_id, kept);
  deepStrictEqual(cardOf(api, dupNight), [dupBout]);
  const { json: events } = await api.call('GET', `/api/venues/${kept}/events`);
  deepStrictEqual(events.map((e: { id: number }) => e.id), [keptNight, dupNight]);
});

Deno.test("the same night at both venues becomes one event: the duplicate's card joins after the kept one's", async () => {
  const api = testApi();
  const kept = await venue(api, manchesterUk);
  const dup = await venue(api, manchesterEngland);
  const night = await event(api, kept, '2021-12-18');
  const keptBouts = [await bout(api, night), await bout(api, night)];
  const sameNight = await event(api, dup, '2021-12-18');
  const dupBouts = [
    await bout(api, sameNight),
    await bout(api, sameNight),
    await bout(api, sameNight),
  ];
  // A finalised fight moves too, and the records it moved stay as they are.
  const { json: finalised } = await api.call('GET', `/api/bouts/${dupBouts[0]}`);
  await finalise(api, dupBouts[0], { decision_type: 'UD', winner: 'A' });
  const winnerBefore = recordOf(api.db, finalised.fighter_a_id);
  const otherNight = await event(api, dup, '2022-01-01');

  const { json: preview } = await api.call('GET', `/api/venues/${dup}/merge/${kept}`);
  deepStrictEqual(preview.combined, [{ date: '2021-12-18', event_id: night, bouts: 3 }]);
  assertEquals(preview.moved, 1);

  assertEquals((await api.call('POST', `/api/venues/${dup}/merge/${kept}`)).status, 200);
  deepStrictEqual(cardOf(api, night), [...keptBouts, ...dupBouts]);
  deepStrictEqual(
    listBoutsForEvent(api.db, night).map((b) => b.card_order),
    [1, 2, 3, 4, 5],
  );
  assertEquals(getEvent(api.db, sameNight), undefined);
  assertEquals(getEvent(api.db, otherNight)!.venue_id, kept);
  assertEquals(getVenue(api.db, dup), undefined);
  deepStrictEqual(recordOf(api.db, finalised.fighter_a_id), winnerBefore);
  const { json: bout0 } = await api.call('GET', `/api/bouts/${dupBouts[0]}`);
  assertEquals(bout0.is_draft, 0);
  assertEquals(bout0.event_id, night);
});

Deno.test("only a day the venue kept already had is combined; two of the duplicate's on one day are not joined to each other", async () => {
  const api = testApi();
  const kept = await venue(api, manchesterUk);
  const dup = await venue(api, manchesterEngland);
  const one = await event(api, dup, '2021-12-18');
  const two = await event(api, dup, '2021-12-18');
  const { json: preview } = await api.call('GET', `/api/venues/${dup}/merge/${kept}`);
  deepStrictEqual(preview.combined, []);
  assertEquals(preview.moved, 2);
  await api.call('POST', `/api/venues/${dup}/merge/${kept}`);
  assertEquals(getEvent(api.db, one)!.venue_id, kept);
  assertEquals(getEvent(api.db, two)!.venue_id, kept);
});

Deno.test('a merge into itself is a 400, and a venue not there is a 404, with nothing changed', async () => {
  const api = testApi();
  const kept = await venue(api, manchesterUk);
  const night = await event(api, kept, '2021-12-18');
  for (const method of ['GET', 'POST']) {
    assertEquals((await api.call(method, `/api/venues/${kept}/merge/${kept}`)).status, 400);
    assertEquals((await api.call(method, `/api/venues/999/merge/${kept}`)).status, 404);
    assertEquals((await api.call(method, `/api/venues/${kept}/merge/999`)).status, 404);
  }
  assertEquals(getEvent(api.db, night)!.venue_id, kept);
  deepStrictEqual({ ...getVenue(api.db, kept) }, { id: kept, ...manchesterUk });
});

Deno.test('DELETE /api/venues/:id deletes a venue no event points to, and nothing else', async () => {
  const api = testApi();
  const empty = await venue(api, wembley);
  const used = await venue(api, manchesterUk);
  await event(api, used, '2021-12-18');
  const deleted = await api.call('DELETE', `/api/venues/${empty}`);
  assertEquals(deleted.status, 204);
  assertEquals(getVenue(api.db, empty), undefined);
  deepStrictEqual({ ...getVenue(api.db, used) }, { id: used, ...manchesterUk });
});

Deno.test('a venue with events is a 409 to DELETE, and one not there a 404, with nothing changed', async () => {
  const api = testApi();
  const used = await venue(api, manchesterUk);
  const night = await event(api, used, '2021-12-18');
  const refused = await api.call('DELETE', `/api/venues/${used}`);
  assertEquals(refused.status, 409);
  assertEquals(refused.json.error, 'the venue has 1 event(s); merge it into another instead');
  deepStrictEqual({ ...getVenue(api.db, used) }, { id: used, ...manchesterUk });
  assertEquals(getEvent(api.db, night)!.venue_id, used);
  assertEquals((await api.call('DELETE', '/api/venues/999')).status, 404);
  assertEquals((await api.call('DELETE', '/api/venues/abc')).status, 404);
});
