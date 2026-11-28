// The TBRB lists stored only where a class's list changed (TBRB.md, "Current
// rankings"; task 12). Tier 3: what a sequence of runs leaves in the
// database, from the saved page in tests/fixtures/tbrb.
import { deepStrictEqual, strictEqual as assertEquals, throws } from 'node:assert/strict';
import type { Database } from '../../server/db/connection.ts';
import { insertAlias } from '../../server/db/fighter-alias.ts';
import { insertFighter } from '../../server/db/fighter.ts';
import { currentRanks, listTbrbSnapshot, rankAsOf } from '../../server/db/tbrb-snapshot.ts';
import { parseRankings, type TbrbList } from '../../server/tbrb/parse.ts';
import { storeChangedLists } from '../../server/tbrb/store.ts';
import { testDatabase } from '../helpers/db.ts';

const live = parseRankings(
  Deno.readTextFileSync(new URL('../fixtures/tbrb/tbrb-2026-11-28.html', import.meta.url)),
);
const HEAVY = 18;
const FLY = 4;
const count = (db: Database) =>
  (db.prepare('SELECT COUNT(*) AS n FROM tbrb_snapshot').get() as { n: number }).n;
const dates = (db: Database) =>
  (db.prepare('SELECT DISTINCT snapshot_date AS d FROM tbrb_snapshot ORDER BY d').all() as {
    d: string;
  }[]).map((r) => r.d);
// The live lists with one class's rows replaced.
const withRows = (lbs: number | null, rows: TbrbList['rows']) =>
  live.map((l) => (l.lbs === lbs ? { ...l, rows } : l));
const fighter = (db: Database, first: string, last: string) =>
  insertFighter(db, {
    first_name: first,
    last_name: last,
    nickname: null,
    colors: null,
    weight: null,
    weight_unit: null,
  });

Deno.test('the first run stores every class, each under its own weight class', () => {
  const db = testDatabase();
  const report = storeChangedLists(db, live, '2026-11-28');
  assertEquals(report.stored.length, 17);
  assertEquals(report.unchanged, 0);
  // Seven champions and 170 ranked: the ten vacant titles store no champion.
  assertEquals(count(db), 177);
  deepStrictEqual(
    listTbrbSnapshot(db, HEAVY, '2026-11-28').slice(0, 2).map((r) => [r.rank, r.fighter_name]),
    [
      [0, 'Oleksandr Usyk'],
      [1, 'Daniel Dubois'],
    ],
  );
  // Super Lightweight is the board's Junior Welterweight (140 lbs).
  assertEquals(listTbrbSnapshot(db, 11, '2026-11-28')[0].fighter_name, 'Shakur Stevenson');
  assertEquals(listTbrbSnapshot(db, FLY, '2026-11-28')[0].rank, 1);
});

Deno.test('the same page the next day stores nothing', () => {
  const db = testDatabase();
  storeChangedLists(db, live, '2026-11-28');
  const report = storeChangedLists(db, live, '2026-11-29');
  deepStrictEqual(report, { stored: [], unchanged: 17, reread: 0 });
  assertEquals(count(db), 177);
  deepStrictEqual(dates(db), ['2026-11-28']);
});

Deno.test('a class whose list changed is stored under the new date; the others are not', () => {
  const db = testDatabase();
  storeChangedLists(db, live, '2026-11-28');
  const heavy = live[0].rows;
  const swapped = [
    heavy[0],
    { rank: 1, name: heavy[2].name },
    { rank: 2, name: heavy[1].name },
    ...heavy.slice(3),
  ];
  const report = storeChangedLists(db, withRows(null, swapped), '2026-12-02');
  deepStrictEqual(report, { stored: ['Heavyweight (+200lbs/+91kg)'], unchanged: 16, reread: 0 });
  assertEquals(listTbrbSnapshot(db, HEAVY, '2026-12-02')[1].fighter_name, 'Agit Kabayel');
  assertEquals(listTbrbSnapshot(db, FLY, '2026-12-02').length, 0);
  // The old list stays: it is the standing for a fight before the change.
  assertEquals(listTbrbSnapshot(db, HEAVY, '2026-11-28')[1].fighter_name, 'Daniel Dubois');
});

Deno.test('a title falling vacant, or filled, is a change', () => {
  const db = testDatabase();
  storeChangedLists(db, live, '2026-11-28');
  const vacated = storeChangedLists(db, withRows(null, live[0].rows.slice(1)), '2026-12-02');
  deepStrictEqual(vacated.stored, ['Heavyweight (+200lbs/+91kg)']);
  const fly = live.find((l) => l.lbs === 112)!.rows;
  const filled = storeChangedLists(
    db,
    withRows(112, [{ rank: 0, name: 'New Champ' }, ...fly]),
    '2026-12-09',
  );
  // Heavyweight's champion is back on this page too: a second change.
  deepStrictEqual(filled.stored, ['Heavyweight (+200lbs/+91kg)', 'FLYweight (112lbs/51kg)']);
  assertEquals(listTbrbSnapshot(db, FLY, '2026-12-09')[0].fighter_name, 'New Champ');
});

Deno.test('a list that changes again the same day replaces that day’s list', () => {
  const db = testDatabase();
  storeChangedLists(db, live, '2026-11-28');
  const heavy = live[0].rows;
  const first = [...heavy.slice(0, 10), { rank: 10, name: 'Someone Else' }];
  const second = [...heavy.slice(0, 10), { rank: 10, name: 'Another One' }];
  storeChangedLists(db, withRows(null, first), '2026-12-02');
  const report = storeChangedLists(db, withRows(null, second), '2026-12-02');
  deepStrictEqual(report.stored, ['Heavyweight (+200lbs/+91kg)']);
  const list = listTbrbSnapshot(db, HEAVY, '2026-12-02');
  assertEquals(list.length, 11);
  assertEquals(list[10].fighter_name, 'Another One');
  // Back to the first day's list: a change against the last one stored, so stored again.
  deepStrictEqual(storeChangedLists(db, live, '2026-12-03').stored, [
    'Heavyweight (+200lbs/+91kg)',
  ]);
});

Deno.test('a name links to the fighter with that exact alias, and only that', () => {
  const db = testDatabase();
  const usyk = fighter(db, 'Oleksandr', 'Usyk');
  insertAlias(db, usyk, 'Oleksandr Usyk');
  // A fighter whose name matches but has no alias is not linked (D14).
  fighter(db, 'Daniel', 'Dubois');
  storeChangedLists(db, live, '2026-11-28');
  const [champ, first] = listTbrbSnapshot(db, HEAVY, '2026-11-28');
  assertEquals(champ.fighter_id, usyk);
  assertEquals(first.fighter_id, null);
  // What the fighter card and the scorecard read now has the stored list.
  deepStrictEqual(currentRanks(db, usyk).map((r) => ({ ...r })), [{
    weight_class_id: HEAVY,
    rank: 0,
    snapshot_date: '2026-11-28',
  }]);
  assertEquals(rankAsOf(db, usyk, HEAVY, '2026-11-29'), 0);
});

Deno.test('a run that fails stores nothing, not even the classes before the failure', () => {
  const db = testDatabase();
  throws(() => storeChangedLists(db, [], '2026-11-28'), /no lists/);
  const strange = [...live, {
    heading: 'Atom (99lbs/45kg)',
    lbs: 99,
    rows: [{ rank: 1, name: 'A' }],
  }];
  throws(() => storeChangedLists(db, strange, '2026-11-28'), /no weight class/);
  assertEquals(count(db), 0);
});

Deno.test('a same-day change back to the list before leaves only that list', () => {
  const db = testDatabase();
  const heavy = live[0].rows;
  const b = withRows(null, [...heavy.slice(0, 10), { rank: 10, name: 'Someone Else' }]);
  const c = withRows(null, [...heavy.slice(0, 10), { rank: 10, name: 'Another One' }]);
  storeChangedLists(db, live, '2026-11-27');
  storeChangedLists(db, b, '2026-11-28');
  // Back to A: the 28th's list goes, the 27th's is the latest, nothing is stored.
  deepStrictEqual(storeChangedLists(db, live, '2026-11-28'), {
    stored: [],
    unchanged: 17,
    reread: 0,
  });
  assertEquals(listTbrbSnapshot(db, HEAVY, '2026-11-28').length, 0);
  deepStrictEqual(dates(db), ['2026-11-27']);
  // A, then B, then C on the 28th: the 28th holds C, the 27th still A.
  storeChangedLists(db, b, '2026-11-28');
  deepStrictEqual(storeChangedLists(db, c, '2026-11-28').stored, ['Heavyweight (+200lbs/+91kg)']);
  assertEquals(listTbrbSnapshot(db, HEAVY, '2026-11-28')[10].fighter_name, 'Another One');
  assertEquals(listTbrbSnapshot(db, HEAVY, '2026-11-27')[10].fighter_name, heavy[10].name);
  // C again the same day: nothing changes.
  deepStrictEqual(storeChangedLists(db, c, '2026-11-28'), { stored: [], unchanged: 17, reread: 0 });
  assertEquals(listTbrbSnapshot(db, HEAVY, '2026-11-28').length, 11);
});

Deno.test('a same-day change with no list before it replaces that day’s list', () => {
  const db = testDatabase();
  const heavy = live[0].rows;
  storeChangedLists(
    db,
    withRows(null, [...heavy.slice(0, 10), { rank: 10, name: 'Someone Else' }]),
    '2026-11-28',
  );
  deepStrictEqual(storeChangedLists(db, live, '2026-11-28').stored, [
    'Heavyweight (+200lbs/+91kg)',
  ]);
  assertEquals(listTbrbSnapshot(db, HEAVY, '2026-11-28')[10].fighter_name, heavy[10].name);
  assertEquals(count(db), 177);
});

Deno.test('a date before a class’s latest list is refused, and nothing is stored', () => {
  const db = testDatabase();
  storeChangedLists(db, live, '2026-11-20');
  throws(
    () => storeChangedLists(db, live, '2026-11-10'),
    /already has a list dated 2026-11-20, after 2026-11-10/,
  );
  deepStrictEqual(dates(db), ['2026-11-20']);
  // The same date or a later one is an ordinary run.
  deepStrictEqual(storeChangedLists(db, live, '2026-11-20').unchanged, 17);
  deepStrictEqual(storeChangedLists(db, live, '2026-11-21').unchanged, 17);
});
