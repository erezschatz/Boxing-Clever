// event: a date and its venue (D117). Deleting an event is its own act, and its bouts
// go with it (the API refuses first when any bout is finalised, SPEC API).
// Deleting bouts never deletes their event, not even the last one: a bout
// filed under the wrong event is removed and the event stays (D23).
import type { Database } from './connection.ts';

export type EventFields = { date: string; venue_id: number };
export type Event = EventFields & { id: number };

export function insertEvent(db: Database, fields: EventFields): number {
  const { lastInsertRowid } = db.prepare(
    'INSERT INTO event (date, venue_id) VALUES (:date, :venue_id)',
  ).run(fields);
  return Number(lastInsertRowid);
}

export function getEvent(db: Database, id: number): Event | undefined {
  return db.prepare('SELECT * FROM event WHERE id = ?').get(id) as Event | undefined;
}

// Newest first, as the events page lists them; with a venue, only the events
// held there, in the same order (a venue's page, task venues-page).
export function listEvents(db: Database, venueId: number | null = null): Event[] {
  return db.prepare(
    `SELECT * FROM event WHERE :venue IS NULL OR venue_id = :venue
     ORDER BY date DESC, id DESC`,
  ).all({ venue: venueId }) as Event[];
}

export function updateEvent(db: Database, id: number, fields: EventFields): boolean {
  const { changes } = db.prepare(
    'UPDATE event SET date = :date, venue_id = :venue_id WHERE id = :id',
  ).run({ ...fields, id });
  return changes > 0;
}

export function deleteEvent(db: Database, id: number): boolean {
  return db.prepare('DELETE FROM event WHERE id = ?').run(id).changes > 0;
}

// The event on this day at this venue, if there is one: the import's key
// for an event (IMPORT.md), since two events can share a day.
export function findEvent(db: Database, date: string, venueId: number): Event | undefined {
  return db.prepare('SELECT * FROM event WHERE date = ? AND venue_id = ? ORDER BY id LIMIT 1')
    .get(date, venueId) as Event | undefined;
}
