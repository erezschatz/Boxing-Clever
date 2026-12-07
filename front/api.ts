// The browser's side of SPEC API: JSON over fetch, and the server's
// `{ error }` thrown as an Error with its status. The wire shapes are the
// server's own types, imported as types only, so the bundle carries nothing
// of the server and the two cannot drift apart unnoticed.
import type { EventView as Event } from '../server/api/events.ts';
import type { Venue, VenueWithNights } from '../server/db/venue.ts';
import type { VenueMergePreview } from '../server/api/venues.ts';
import type { Fighter } from '../server/db/fighter.ts';
import type { WeightClass } from '../server/db/weight-class.ts';
import type { Title } from '../server/db/title.ts';
import type { BoutView } from '../server/api/card.ts';
import type { DeleteDone, DeletePreview } from '../server/api/bouts.ts';
import type { MergePreview, Standing } from '../server/api/fighters.ts';
import type {
  ArchiveMonthView,
  FilePreview,
  FileReport,
  LinkDone,
  StoredDay,
  TbrbFiling,
  TbrbName,
} from '../server/api/tbrb.ts';

export type {
  ArchiveMonthView,
  BoutView,
  DeleteDone,
  DeletePreview,
  Event,
  Fighter,
  FilePreview,
  FileReport,
  LinkDone,
  MergePreview,
  Standing,
  StoredDay,
  TbrbFiling,
  TbrbName,
  Title,
  Venue,
  VenueMergePreview,
  VenueWithNights,
  WeightClass,
};

// GET /venues/:id/events: each event with its card, newest first.
export type VenueEvent = Event & { bouts: BoutView[] };

// The server's no, with its whole body: a 400's issues or problems become
// the message, and a 409 may carry a `preview` the dialog shows (D30, D31).
export class ApiError extends Error {
  constructor(readonly status: number, message: string, readonly body: unknown = null) {
    super(message);
  }
}

type ErrorBody = {
  error?: string;
  issues?: { path?: (string | number)[]; message: string }[];
  problems?: { message: string }[];
};

// "invalid body: weight_unit: weight and weight_unit go together", so a
// form can say what to fix.
export function errorText(body: ErrorBody | null, fallback: string): string {
  if (!body?.error) return fallback;
  const details = [
    ...(body.issues ?? []).map((i) => (i.path?.length ? `${i.path.join('.')}: ` : '') + i.message),
    ...(body.problems ?? []).map((p) => p.message),
  ];
  return details.length > 0 ? `${body.error}: ${details.join('; ')}` : body.error;
}

// A JSON body for a write.
export function json(method: string, body?: unknown): RequestInit {
  return body === undefined ? { method } : {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  };
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch('/api' + path, {
    ...init,
    headers: { accept: 'application/json', ...init?.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(res.status, errorText(body, `${res.status} ${res.statusText}`), body);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

// The reference lists a page joins against by id: every fighter, class and
// title (D34). One user's database is small enough to read whole.
export async function references() {
  const [fighters, classes, titles] = await Promise.all([
    api<Fighter[]>('/fighters'),
    api<WeightClass[]>('/weight-classes'),
    api<Title[]>('/titles'),
  ]);
  return { fighters: byId(fighters), classes: byId(classes), titles: byId(titles) };
}

export function byId<T extends { id: number }>(rows: T[]): Map<number, T> {
  return new Map(rows.map((row) => [row.id, row]));
}
