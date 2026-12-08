// /api/venues: where events were held, each typed once (D117, task venues).
// Listed with the nights scored at each, added, edited, and merged into
// another (task venues-page). A venue with events goes only by a merge, once
// they have moved; one with none, made in the event form for an event never
// saved there, is deleted (the 2026-12-08 decision). The same four parts
// twice is a 409 (the venue_place index).
import { type Context, Hono } from 'hono';
import { z } from 'zod';
import { transaction } from '../db/connection.ts';
import { deleteEvent, findEvent, listEvents, updateEvent } from '../db/event.ts';
import { listBoutsForEvent, moveCard } from '../db/bout.ts';
import {
  deleteVenue,
  getVenue,
  insertVenue,
  listVenuesWithNights,
  updateVenue,
  type VenueWithNights,
} from '../db/venue.ts';
import { eventCard, eventView } from './events.ts';
import { conflict, type GetDb, notFound, pathId, readBody } from './http.ts';

// A region left empty is none: "London, UK" has no state.
const region = z.string().trim().nullable().transform((r) => (r ? r : null));

export const venueSchema = z.strictObject({
  name: z.string().trim().min(1),
  city: z.string().trim().min(1),
  region,
  country: z.string().trim().min(1),
});

export function venueRoutes(db: GetDb): Hono {
  const routes = new Hono();

  routes.get('/', (c) => c.json(listVenuesWithNights(db())));

  routes.post('/', async (c) => {
    const body = await readBody(c, venueSchema);
    if (!body.ok) return body.response;
    const id = insertVenue(db(), body.data);
    return c.json(getVenue(db(), id), 201);
  });

  routes.get('/:id', (c) => {
    const id = pathId(c);
    const venue = id && getVenue(db(), id);
    return venue ? c.json(venue) : notFound(c, 'venue');
  });

  // Fixing a venue fixes it on every event held there.
  routes.patch('/:id', async (c) => {
    const id = pathId(c);
    const venue = id && getVenue(db(), id);
    if (!id || !venue) return notFound(c, 'venue');
    const body = await readBody(c, venueSchema.partial());
    if (!body.ok) return body.response;
    // Checked as it will stand: a venue the migration left with an empty
    // city or country (D118) is fixed whole, not left half-empty.
    const { name, city, region, country } = { ...venue, ...body.data };
    const merged = venueSchema.safeParse({ name, city, region, country });
    if (!merged.success) {
      return c.json({ error: 'invalid body', issues: merged.error.issues }, 400);
    }
    updateVenue(db(), id, merged.data);
    return c.json(getVenue(db(), id));
  });

  // Only a venue no event points to. The count and the delete are one
  // transaction, whose BEGIN IMMEDIATE holds the write lock (D215): an event
  // another process adds there meanwhile makes it a 409, not a foreign-key
  // failure.
  routes.delete('/:id', (c) =>
    transaction(db(), () => {
      const id = pathId(c);
      if (!id || !getVenue(db(), id)) return notFound(c, 'venue');
      const nights = listEvents(db(), id).length;
      if (nights > 0) {
        return conflict(c, `the venue has ${nights} event(s); merge it into another instead`);
      }
      deleteVenue(db(), id);
      return c.body(null, 204);
    }));

  // The venue's events, newest first, each as GET /events/:id answers it with
  // its card, as GET /events/:id/bouts answers that (task venues-page).
  routes.get('/:id/events', (c) => {
    const id = pathId(c);
    if (!id || !getVenue(db(), id)) return notFound(c, 'venue');
    return c.json(
      listEvents(db(), id).map((event) => ({
        ...eventView(db(), event),
        bouts: eventCard(db(), event.id),
      })),
    );
  });

  // :id is the duplicate, :targetId the venue kept. GET says what a merge
  // would do; POST does it, in one transaction: each of the duplicate's events
  // moves to the venue kept, except one on a day the venue kept already has an
  // event, which is the same night written two ways, so its card joins that
  // event's, after its bouts, and it is deleted (the 2026-12-07 decision).
  // Then the duplicate is deleted. Answers what was done, in the preview's
  // shape.
  routes.get('/:id/merge/:targetId', (c) => {
    const plan = mergePlan(c, db);
    return plan.ok ? c.json(plan.preview) : plan.response;
  });

  // The plan is read inside the transaction, which holds the write lock from
  // its BEGIN (D215): an event another process adds meanwhile, an import's,
  // is in it, not left behind to fail the venue's delete or split a night.
  routes.post('/:id/merge/:targetId', (c) =>
    transaction(db(), () => {
      const plan = mergePlan(c, db);
      if (!plan.ok) return plan.response;
      const { preview, moves } = plan;
      for (const move of moves) {
        if (move.into === null) {
          updateEvent(db(), move.event.id, { date: move.event.date, venue_id: preview.target.id });
        } else {
          moveCard(db(), move.event.id, move.into);
          deleteEvent(db(), move.event.id);
        }
      }
      deleteVenue(db(), preview.duplicate.id);
      return c.json(preview);
    }));

  return routes;
}

// The wire shape of a venue merge's preview and answer (front/api.ts).
export type VenueMergePreview = {
  duplicate: VenueWithNights;
  target: VenueWithNights;
  // The duplicate's events that move to the venue kept as they are.
  moved: number;
  // The days both venues have an event: those nights become one, the
  // duplicate's bouts joining the card of the venue kept's event.
  combined: { date: string; event_id: number; bouts: number }[];
};

type Move = { event: { id: number; date: string }; into: number | null };
type MergePlan =
  | { ok: false; response: Response }
  | { ok: true; preview: VenueMergePreview; moves: Move[] };

function mergePlan(c: Context, db: GetDb): MergePlan {
  const dupId = pathId(c);
  const targetId = pathId(c, 'targetId');
  const withNights = (id: number | null) =>
    id === null ? undefined : listVenuesWithNights(db()).find((v) => v.id === id);
  const dup = withNights(dupId);
  const target = withNights(targetId);
  if (!dup) return { ok: false, response: notFound(c, 'venue') };
  if (!target) return { ok: false, response: notFound(c, 'target venue') };
  if (dup.id === target.id) {
    return { ok: false, response: c.json({ error: 'a venue cannot be merged into itself' }, 400) };
  }
  // Decided against the venue kept as it stands before the merge: an event of
  // the duplicate's joins only an event the venue kept already had that day.
  const moves: Move[] = listEvents(db(), dup.id).map((event) => ({
    event,
    into: findEvent(db(), event.date, target.id)?.id ?? null,
  }));
  const combined = moves
    .filter((m) => m.into !== null)
    .map((m) => ({
      date: m.event.date,
      event_id: m.into!,
      bouts: listBoutsForEvent(db(), m.event.id).length,
    }));
  const preview: VenueMergePreview = {
    duplicate: dup,
    target,
    moved: moves.length - combined.length,
    combined,
  };
  return { ok: true, preview, moves };
}
