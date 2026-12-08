// Database files for the back-fill script's test (tests/tbrb/reread-script.test.ts),
// made and read in a `deno eval` of their own, since the test itself may not
// write: a file where a bout's rank was left behind by a list stored with no
// re-read after it, or one a migration behind; and the ranks a file holds.
import { createApp } from '../../server/api/app.ts';
import { openDatabase } from '../../server/db/connection.ts';
import { migrate, readMigrations } from '../../server/db/migrate.ts';
import { insertTbrbRow } from '../../server/db/tbrb-snapshot.ts';
import { type Api, finalise, HEAVYWEIGHT, usykFury } from './api.ts';

// Usyk v Fury, finalised, then Usyk stored as champion before the fight, as
// an import might store him: the bout's rank is behind the list. Answers the
// bout's id.
export async function leftBehind(path: string): Promise<number> {
  const db = openDatabase(path);
  migrate(db);
  // An unexpected error goes to stderr (createApp's default), where the
  // script test shows it; nothing here reads `logged`.
  const app = createApp(() => db);
  const api: Api = {
    db,
    logged: [],
    async call(method, url, body) {
      const init: RequestInit = { method };
      if (body !== undefined) {
        init.body = JSON.stringify(body);
        init.headers = { 'content-type': 'application/json' };
      }
      const res = await app.request('http://boxing.test' + url, init);
      const text = await res.text();
      return { status: res.status, json: text ? JSON.parse(text) : null };
    },
  };
  const { aId, boutId } = await usykFury(api);
  await finalise(api, boutId, { decision_type: 'SD', winner: 'A' });
  insertTbrbRow(db, {
    snapshot_date: '2024-05-01',
    weight_class_id: HEAVYWEIGHT,
    rank: 0,
    fighter_name: 'Oleksandr Usyk',
    fighter_id: aId,
  });
  db.close();
  return boutId;
}

// A database brought only up to the migration before the last.
export function oneBehind(path: string): void {
  const all = readMigrations();
  migrate(openDatabase(path), all.slice(0, -1));
}

export function rankOf(path: string, boutId: number): number | null {
  const row = openDatabase(path).prepare('SELECT a_tbrb_rank FROM bout WHERE id = ?').get(boutId);
  return (row?.a_tbrb_rank as number | null) ?? null;
}

export function versions(path: string): number[] {
  return openDatabase(path).prepare('SELECT version FROM schema_version ORDER BY version').all()
    .map((r) => r.version as number);
}
