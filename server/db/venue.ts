// venue: where an event was held, typed once (D117, task venues): a name, a
// city, a region (a state or province, or null) and a country. Two venues
// never share all four (the venue_place index); the API says so as a 409.
import type { Database } from './connection.ts';

export type VenueFields = { name: string; city: string; region: string | null; country: string };
export type Venue = VenueFields & { id: number };
// A venue with the number of events held there, for the venues page (task
// venues-page): each event is a night scored there.
export type VenueWithNights = Venue & { nights: number };

export function insertVenue(db: Database, fields: VenueFields): number {
  const { lastInsertRowid } = db.prepare(
    `INSERT INTO venue (name, city, region, country)
     VALUES (:name, :city, :region, :country)`,
  ).run(fields);
  return Number(lastInsertRowid);
}

export function getVenue(db: Database, id: number): Venue | undefined {
  return db.prepare('SELECT * FROM venue WHERE id = ?').get(id) as Venue | undefined;
}

// Every venue with its nights, by country, then city, then name, as a list
// of places reads.
export function listVenuesWithNights(db: Database): VenueWithNights[] {
  return db.prepare(
    `SELECT venue.*, count(event.id) AS nights FROM venue
     LEFT JOIN event ON event.venue_id = venue.id
     GROUP BY venue.id ORDER BY venue.country, venue.city, venue.name, venue.id`,
  ).all() as VenueWithNights[];
}

// Only a merge deletes a venue, once its events have moved to the one kept
// (task venues-page); the events' foreign key refuses it before then.
export function deleteVenue(db: Database, id: number): boolean {
  return db.prepare('DELETE FROM venue WHERE id = ?').run(id).changes > 0;
}

export function updateVenue(db: Database, id: number, fields: VenueFields): boolean {
  const { changes } = db.prepare(
    `UPDATE venue SET name = :name, city = :city, region = :region, country = :country
     WHERE id = :id`,
  ).run({ ...fields, id });
  return changes > 0;
}

// The venue with these four parts, as the import looks a place up before
// making it (IMPORT.md, "Places"). The same comparison as the unique index.
export function findVenue(db: Database, place: VenueFields): Venue | undefined {
  return db.prepare(
    `SELECT * FROM venue WHERE name = :name AND city = :city
       AND coalesce(region, '') = coalesce(:region, '') AND country = :country`,
  ).get(place) as Venue | undefined;
}
