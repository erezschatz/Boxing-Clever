// The TBRB lists stored only where a class's list changed (TBRB.md): by the
// daily run (task 12) and by the history tool filing a past page (task 13).
// Tier 3: what a sequence of runs leaves in the database, from the saved page
// in tests/fixtures/tbrb.
import { deepStrictEqual, strictEqual as assertEquals, throws } from 'node:assert/strict';
import type { Database } from '../../server/db/connection.ts';
import { insertAlias } from '../../server/db/fighter-alias.ts';
import { insertFighter } from '../../server/db/fighter.ts';
import { currentRanks, listTbrbSnapshot, rankAsOf } from '../../server/db/tbrb-snapshot.ts';
import { parseRankings, type TbrbList } from '../../server/tbrb/parse.ts';
import { fileLists, previewFileLists, storeChangedLists } from '../../server/tbrb/store.ts';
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

// The history tool (task 13): a page from the past, filed under its date.
const heavyRows = live[0].rows;
const heavyB = withRows(null, [...heavyRows.slice(0, 10), { rank: 10, name: 'Someone Else' }]);
const heavyC = withRows(null, [...heavyRows.slice(0, 10), { rank: 10, name: 'Another One' }]);
const filed = (report: ReturnType<typeof fileLists>, lbs: number | null) =>
  report.classes.find((c) => live.find((l) => l.heading === c.heading)!.lbs === lbs)!;

Deno.test('a list filed before the latest is stored under its date; the later list stays', () => {
  const db = testDatabase();
  storeChangedLists(db, live, '2026-11-28');
  const report = fileLists(db, heavyB, '2024-06-14');
  // Every class is new that far back: nothing was stored before it.
  assertEquals(report.classes.filter((c) => c.stored).length, 17);
  const heavy = filed(report, null);
  deepStrictEqual(
    { ...heavy, rows: heavy.rows.length },
    {
      weight_class_id: HEAVY,
      heading: 'Heavyweight (+200lbs/+91kg)',
      stored: true,
      replaced: false,
      compared_with: null,
      dropped: null,
      rows: 11,
    },
  );
  deepStrictEqual(dates(db), ['2024-06-14', '2026-11-28']);
  assertEquals(listTbrbSnapshot(db, HEAVY, '2024-06-14')[10].fighter_name, 'Someone Else');
  assertEquals(listTbrbSnapshot(db, HEAVY, '2026-11-28')[10].fighter_name, heavyRows[10].name);
});

Deno.test('a list filed in the past that is the list before it stores nothing', () => {
  const db = testDatabase();
  fileLists(db, live, '2024-01-01');
  storeChangedLists(db, heavyB, '2026-11-28');
  const report = fileLists(db, live, '2024-06-14');
  assertEquals(report.classes.filter((c) => c.stored).length, 0);
  assertEquals(filed(report, null).compared_with, '2024-01-01');
  deepStrictEqual(dates(db), ['2024-01-01', '2026-11-28']);
});

Deno.test('a list filed in the past that the next list repeats leaves that copy out', () => {
  const db = testDatabase();
  fileLists(db, live, '2024-01-01');
  storeChangedLists(db, heavyB, '2026-11-28');
  // The change to B is found to have happened by 2024-06-14: the list of
  // 2026-11-28 recorded no change, so only the earlier one stands.
  const report = fileLists(db, heavyB, '2024-06-14');
  deepStrictEqual(
    report.classes.filter((c) => c.stored || c.dropped).map((c) => [c.heading, c.dropped]),
    [['Heavyweight (+200lbs/+91kg)', '2026-11-28']],
  );
  assertEquals(listTbrbSnapshot(db, HEAVY, '2026-11-28').length, 0);
  assertEquals(listTbrbSnapshot(db, HEAVY, '2024-06-14')[10].fighter_name, 'Someone Else');
  // The other classes' lists of 2024-01-01 stand, unchanged, as before.
  deepStrictEqual(dates(db), ['2024-01-01', '2024-06-14']);
  assertEquals(rankAsOfName(db, HEAVY, '2026-12-01', 'Someone Else'), 10);
});

Deno.test('a page filed under a date that has a list replaces it, or matches it', () => {
  const db = testDatabase();
  fileLists(db, live, '2024-01-01');
  fileLists(db, heavyB, '2024-06-14');
  const same = fileLists(db, heavyB, '2024-06-14');
  assertEquals(same.classes.filter((c) => c.stored || c.replaced).length, 0);
  assertEquals(filed(same, null).compared_with, '2024-06-14');
  const other = fileLists(db, heavyC, '2024-06-14');
  deepStrictEqual(
    [filed(other, null).stored, filed(other, null).replaced, filed(other, null).compared_with],
    [true, true, '2024-01-01'],
  );
  assertEquals(listTbrbSnapshot(db, HEAVY, '2024-06-14')[10].fighter_name, 'Another One');
  // Back to the list before: that day's list goes and nothing is stored.
  const back = fileLists(db, live, '2024-06-14');
  deepStrictEqual([filed(back, null).stored, filed(back, null).replaced], [false, true]);
  deepStrictEqual(dates(db), ['2024-01-01']);
});

Deno.test('the preview answers what filing would do and leaves nothing stored', () => {
  const db = testDatabase();
  storeChangedLists(db, heavyB, '2026-11-28');
  const before = count(db);
  const preview = previewFileLists(db, heavyB, '2024-06-14');
  assertEquals(count(db), before);
  deepStrictEqual(dates(db), ['2026-11-28']);
  // Filing it then does exactly what the preview said.
  deepStrictEqual(fileLists(db, heavyB, '2024-06-14'), preview);
  deepStrictEqual(dates(db), ['2024-06-14']);
});

Deno.test('a filed row says which fighter its name links to, by alias only', () => {
  const db = testDatabase();
  const usyk = fighter(db, 'Oleksandr', 'Usyk');
  insertAlias(db, usyk, 'Oleksandr Usyk');
  fighter(db, 'Daniel', 'Dubois');
  const rows = filed(previewFileLists(db, live, '2024-06-14'), null).rows;
  deepStrictEqual(rows.slice(0, 2), [
    { rank: 0, name: 'Oleksandr Usyk', fighter_id: usyk },
    { rank: 1, name: 'Daniel Dubois', fighter_id: null },
  ]);
});

Deno.test('a filed page that fails stores nothing', () => {
  const db = testDatabase();
  storeChangedLists(db, live, '2026-11-28');
  throws(() => fileLists(db, [], '2024-06-14'), /no lists/);
  const strange = [...heavyB, {
    heading: 'Atom (99lbs/45kg)',
    lbs: 99,
    rows: [{ rank: 1, name: 'A' }],
  }];
  throws(() => fileLists(db, strange, '2024-06-14'), /no weight class/);
  deepStrictEqual(dates(db), ['2026-11-28']);
});

Deno.test('a tied list is stored in the page’s order and read back the same', () => {
  const db = testDatabase();
  const tied = withRows(null, [
    { rank: 0, name: 'Champ' },
    { rank: 1, name: 'Zed' },
    { rank: 1, name: 'Abe' },
    { rank: 3, name: 'Mid' },
  ]);
  fileLists(db, tied, '2023-01-24');
  deepStrictEqual(
    listTbrbSnapshot(db, HEAVY, '2023-01-24').map((r) => [r.rank, r.fighter_name]),
    [[0, 'Champ'], [1, 'Zed'], [1, 'Abe'], [3, 'Mid']],
  );
  // The same tied list again is the same list.
  assertEquals(storeChangedLists(db, tied, '2023-02-01').unchanged, 17);
  assertEquals(fileLists(db, tied, '2023-01-30').classes.filter((c) => c.stored).length, 0);
});

// A name's rank in a class as of a date, by the name as stored.
function rankAsOfName(db: Database, classId: number, date: string, name: string): number | null {
  const row = db.prepare(
    `SELECT rank FROM tbrb_snapshot WHERE weight_class_id = ? AND fighter_name = ?
     AND snapshot_date = (SELECT MAX(snapshot_date) FROM tbrb_snapshot
                          WHERE weight_class_id = ? AND snapshot_date <= ?)`,
  ).get(classId, name, classId, date) as { rank: number } | undefined;
  return row?.rank ?? null;
}

// The log of filings (D188): every filing, whatever it stored; never a preview.
const filings = (db: Database) =>
  db.prepare(
    'SELECT snapshot_date, source, stored, removed, dropped, reread, edited FROM tbrb_filing ORDER BY id',
  )
    .all().map((r) => ({ ...r }));

Deno.test('each filing is logged with what it did, even one that stored nothing', () => {
  const db = testDatabase();
  fileLists(db, live, '2024-01-01', {
    source: 'https://web.archive.org/web/20240101000000/https://tbrb.org/rankings',
  });
  fileLists(db, live, '2024-02-01');
  storeChangedLists(db, heavyB, '2026-11-28');
  fileLists(db, heavyB, '2024-06-14');
  previewFileLists(db, heavyC, '2024-07-01');
  deepStrictEqual(filings(db), [
    {
      snapshot_date: '2024-01-01',
      source: 'https://web.archive.org/web/20240101000000/https://tbrb.org/rankings',
      stored: 17,
      removed: 0,
      dropped: 0,
      reread: 0,
      edited: 0,
    },
    // The same lists as the month before: nothing stored, but filed.
    {
      snapshot_date: '2024-02-01',
      source: null,
      stored: 0,
      removed: 0,
      dropped: 0,
      reread: 0,
      edited: 0,
    },
    {
      snapshot_date: '2024-06-14',
      source: null,
      stored: 1,
      removed: 0,
      dropped: 1,
      reread: 0,
      edited: 0,
    },
  ]);
  // A month of the board's archive, filed as Erez corrected it (D190).
  fileLists(db, live, '2024-03-01', { source: 'https://tbrb.org/rankings-archive', edited: true });
  deepStrictEqual(filings(db).at(-1), {
    snapshot_date: '2024-03-01',
    source: 'https://tbrb.org/rankings-archive',
    stored: 0,
    removed: 0,
    dropped: 0,
    reread: 0,
    edited: 1,
  });
  // The daily run is not a filing.
  assertEquals(filings(db).some((f) => f.snapshot_date === '2026-11-28'), false);
});

Deno.test('a filing that fails is not logged', () => {
  const db = testDatabase();
  throws(() => fileLists(db, [], '2024-06-14'), /no lists/);
  deepStrictEqual(filings(db), []);
});
