// /api/tbrb (tasks 12 and 13): the stored lists, the unlinked names, linking
// and hiding them, a bout's copied rank read again when a list or a link
// changes it (D14, D171, D172, D173), and a past page filed by the history
// tool. Tier 3: HTTP in, and what it leaves in
// the database. The lists are the saved page of 2026-11-28, stored as the
// daily run stores them, under whatever date a test needs.
import { deepStrictEqual, match, strictEqual as assertEquals } from 'node:assert/strict';
import { getBout } from '../../server/db/bout.ts';
import { insertAlias, listAliases } from '../../server/db/fighter-alias.ts';
import { insertTbrbRow } from '../../server/db/tbrb-snapshot.ts';
import { parseRankings, type TbrbList } from '../../server/tbrb/parse.ts';
import { rereadEveryRank } from '../../server/tbrb/reread.ts';
import { storeChangedLists } from '../../server/tbrb/store.ts';
import { type Api, finalise, HEAVYWEIGHT, testApi, usykFury, venueId } from '../helpers/api.ts';

const live = parseRankings(
  Deno.readTextFileSync(new URL('../fixtures/tbrb/tbrb-2026-11-28.html', import.meta.url)),
);
const withHeavy = (rows: TbrbList['rows']) =>
  live.map((l) => (l.lbs === null ? { ...l, rows } : l));
const count = (api: Api, where = '1') =>
  (api.db.prepare(`SELECT COUNT(*) AS n FROM tbrb_snapshot WHERE ${where}`).get() as { n: number })
    .n;
const names = async (api: Api) =>
  (await api.call('GET', '/api/tbrb/names')).json as {
    name: string;
    hidden: boolean;
    rows: number;
    snapshot_date: string;
    weight_class_id: number;
    rank: number;
    suggestions: { fighter_id: number; exact: boolean }[];
  }[];

// Usyk v Fury on 2024-05-18, finalised, with the lists stored on 2024-05-01:
// Usyk is the list's champion, but no alias links him yet.
async function scored() {
  const api = testApi();
  const ids = await usykFury(api);
  storeChangedLists(api.db, live, '2024-05-01');
  await finalise(api, ids.boutId, { decision_type: 'SD', winner: 'A' });
  return { api, ...ids };
}

Deno.test('an unlinked name is listed with where it stood and the fighters it may be', async () => {
  const { api, aId } = await scored();
  const usyk = (await names(api)).find((n) => n.name === 'Oleksandr Usyk')!;
  deepStrictEqual(usyk, {
    name: 'Oleksandr Usyk',
    rows: 1,
    snapshot_date: '2024-05-01',
    weight_class_id: HEAVYWEIGHT,
    rank: 0,
    hidden: false,
    suggestions: [{ fighter_id: aId, exact: true }],
  });
  // Every name on the lists links to no one yet; most suggest no one.
  assertEquals((await names(api)).length, 177);
  assertEquals((await names(api)).find((n) => n.name === 'Daniel Dubois')!.suggestions.length, 0);
});

Deno.test('linking a name makes it the alias, links its rows and re-reads the bouts', async () => {
  const { api, aId, boutId } = await scored();
  assertEquals(getBout(api.db, boutId)!.a_tbrb_rank, null);
  const res = await api.call('POST', '/api/tbrb/names/link', {
    name: 'Oleksandr Usyk',
    fighter_id: aId,
  });
  assertEquals(res.status, 200);
  deepStrictEqual(res.json, { name: 'Oleksandr Usyk', fighter_id: aId, rows: 1, reread: 1 });
  deepStrictEqual(listAliases(api.db, aId).map((a) => a.alias), ['Oleksandr Usyk']);
  // Champion on the night: the last list before the fight (D25).
  assertEquals(getBout(api.db, boutId)!.a_tbrb_rank, 0);
  // Fury is #4 on that list, but his name is not linked yet: still unranked.
  assertEquals(getBout(api.db, boutId)!.b_tbrb_rank, null);
  assertEquals((await names(api)).some((n) => n.name === 'Oleksandr Usyk'), false);
  deepStrictEqual((await api.call('GET', `/api/tbrb/fighters/${aId}`)).json, [
    { snapshot_date: '2024-05-01', weight_class_id: HEAVYWEIGHT, rank: 0 },
  ]);
  deepStrictEqual((await api.call('GET', `/api/fighters/${aId}/standing`)).json.tbrb, [
    { weight_class_id: HEAVYWEIGHT, rank: 0, snapshot_date: '2024-05-01' },
  ]);
  // A list the daily run stores later links the name by its alias at once.
  storeChangedLists(
    api.db,
    withHeavy([
      { rank: 1, name: 'Oleksandr Usyk' },
      ...live[0].rows.slice(1, 10).map((r, i) => ({ rank: i + 2, name: r.name })),
    ]),
    '2024-06-01',
  );
  assertEquals(count(api, `fighter_id = ${aId}`), 2);
});

Deno.test('a name is linked to the fighter Erez picks, suggested or not', async () => {
  const { api, bId } = await scored();
  const res = await api.call('POST', '/api/tbrb/names/link', {
    name: 'Tyson Fury',
    fighter_id: bId,
  });
  assertEquals(res.status, 200);
  assertEquals(res.json.rows, 1);
});

Deno.test('a list stored later re-reads the bouts it governs, and only those', async () => {
  const { api, aId, boutId } = await scored();
  await api.call('POST', '/api/tbrb/names/link', { name: 'Oleksandr Usyk', fighter_id: aId });
  // An earlier bout of Usyk's, finalised before any list: unranked, and stays so.
  const early =
    (await api.call('POST', '/api/events', { date: '2024-04-01', venue_id: await venueId(api) }))
      .json;
  const fury2 = (await api.call('GET', `/api/bouts/${boutId}`)).json.fighter_b_id;
  const earlyBout = (await api.call('POST', '/api/bouts', {
    event_id: early.id,
    weight_class_id: HEAVYWEIGHT,
    scheduled_rounds: 12,
    fighter_a_id: aId,
    fighter_b_id: fury2,
  })).json.id;
  await finalise(api, earlyBout, { decision_type: 'UD', winner: 'A' });
  assertEquals(getBout(api.db, earlyBout)!.a_tbrb_rank, null);
  // Usyk drops to #1 on a list of 2024-05-10, before the fight on the 18th.
  const dropped = [
    { rank: 1, name: 'Oleksandr Usyk' },
    ...live[0].rows.slice(1, 10).map((r, i) => ({ rank: i + 2, name: r.name })),
  ];
  const report = storeChangedLists(api.db, withHeavy(dropped), '2024-05-10');
  assertEquals(report.reread, 1);
  assertEquals(getBout(api.db, boutId)!.a_tbrb_rank, 1);
  assertEquals(getBout(api.db, earlyBout)!.a_tbrb_rank, null);
});

Deno.test('a side with no snapshot, or a bout at a contracted weight, has no rank to re-read', async () => {
  const api = testApi();
  const { aId, boutId } = await usykFury(api);
  storeChangedLists(api.db, live, '2024-05-01');
  // Never saved: no snapshot at all.
  await api.call('POST', '/api/tbrb/names/link', { name: 'Oleksandr Usyk', fighter_id: aId });
  assertEquals(getBout(api.db, boutId)!.a_tbrb_rank, null);
  assertEquals(getBout(api.db, boutId)!.a_won, null);
  // At a contracted weight: saved, but no class to read (D59).
  const other = testApi();
  const ids = await usykFury(other);
  await other.call('PATCH', `/api/bouts/${ids.boutId}`, {
    weight_class_id: null,
    contracted_weight: 210,
  });
  storeChangedLists(other.db, live, '2024-05-01');
  await finalise(other, ids.boutId, { decision_type: 'UD', winner: 'A' });
  const res = await other.call('POST', '/api/tbrb/names/link', {
    name: 'Oleksandr Usyk',
    fighter_id: ids.aId,
  });
  assertEquals(res.json.reread, 0);
  assertEquals(getBout(other.db, ids.boutId)!.a_tbrb_rank, null);
});

Deno.test('linking refuses an unknown fighter, a name on no list, and another fighter’s alias', async () => {
  const { api, aId, bId } = await scored();
  const link = (name: string, fighter_id: number) =>
    api.call('POST', '/api/tbrb/names/link', { name, fighter_id });
  assertEquals((await link('Oleksandr Usyk', 9999)).status, 404);
  assertEquals((await link('Nobody Atall', aId)).status, 404);
  assertEquals(
    (await api.call('POST', '/api/tbrb/names/link', { name: '', fighter_id: aId })).status,
    400,
  );
  // "Daniel Dubois" is Fury's alias, but the rows came before it: no link to Usyk.
  insertAlias(api.db, bId, 'Daniel Dubois');
  assertEquals((await link('Daniel Dubois', aId)).status, 409);
  assertEquals(count(api, `fighter_name = 'Daniel Dubois' AND fighter_id IS NULL`), 1);
  // To the fighter whose alias it already is, it links without a second alias.
  assertEquals((await link('Daniel Dubois', bId)).status, 200);
  deepStrictEqual(listAliases(api.db, bId).map((a) => a.alias), ['Daniel Dubois']);
  // Linked once, it is no longer an unlinked name.
  assertEquals((await link('Daniel Dubois', bId)).status, 404);
});

Deno.test('hiding a name keeps its rows and keeps it linkable; linking shows it again', async () => {
  const { api, bId } = await scored();
  const hide = (name: string, hidden: boolean) =>
    api.call('PUT', '/api/tbrb/names/hidden', { name, hidden });
  deepStrictEqual((await hide('Daniel Dubois', true)).json, {
    name: 'Daniel Dubois',
    hidden: true,
  });
  assertEquals((await names(api)).find((n) => n.name === 'Daniel Dubois')!.hidden, true);
  assertEquals(count(api, `fighter_name = 'Daniel Dubois'`), 1);
  // Shown again.
  await hide('Daniel Dubois', false);
  assertEquals((await names(api)).find((n) => n.name === 'Daniel Dubois')!.hidden, false);
  // Hidden, then linked (a boxer watched later): linked, and no longer hidden.
  await hide('Daniel Dubois', true);
  assertEquals(
    (await api.call('POST', '/api/tbrb/names/link', { name: 'Daniel Dubois', fighter_id: bId }))
      .status,
    200,
  );
  assertEquals(api.db.prepare('SELECT COUNT(*) AS n FROM tbrb_hidden_name').get()!.n, 0);
  assertEquals((await hide('Nobody Atall', true)).status, 404);
  assertEquals(
    (await api.call('PUT', '/api/tbrb/names/hidden', { name: 'Daniel Dubois' })).status,
    400,
  );
});

Deno.test('the current lists are each class’s latest, champion first', async () => {
  const { api } = await scored();
  storeChangedLists(api.db, withHeavy(live[0].rows.slice(1)), '2024-06-01');
  const current = (await api.call('GET', '/api/tbrb/current')).json as {
    weight_class_id: number;
    snapshot_date: string;
    rows: { rank: number; fighter_name: string; fighter_id: number | null }[];
  }[];
  assertEquals(current.length, 17);
  const heavy = current.find((l) => l.weight_class_id === HEAVYWEIGHT)!;
  assertEquals(heavy.snapshot_date, '2024-06-01');
  deepStrictEqual(heavy.rows[0], { rank: 1, fighter_name: 'Daniel Dubois', fighter_id: null });
  assertEquals(current.find((l) => l.weight_class_id === 17)!.snapshot_date, '2024-05-01');
  assertEquals((await api.call('GET', '/api/tbrb/fighters/9999')).status, 404);
});

Deno.test('a merge re-reads the target’s bouts against the rows the duplicate brings', async () => {
  const { api, aId, boutId } = await scored();
  // The same man entered twice: the board's name is linked to the duplicate.
  const dup =
    (await api.call('POST', '/api/fighters', { first_name: 'Olexandr', last_name: 'Usyk' })).json
      .id;
  await api.call('POST', '/api/tbrb/names/link', { name: 'Oleksandr Usyk', fighter_id: dup });
  assertEquals(getBout(api.db, boutId)!.a_tbrb_rank, null);
  const merged = await api.call('POST', `/api/fighters/${dup}/merge/${aId}?records=add`);
  assertEquals(merged.status, 200);
  // Usyk's own bout now reads the list the duplicate brought: champion.
  assertEquals(getBout(api.db, boutId)!.a_tbrb_rank, 0);
});

Deno.test('a merge whose duplicate brings no TBRB rows changes no bout’s rank', async () => {
  const { api, aId, boutId } = await scored();
  await api.call('POST', '/api/tbrb/names/link', { name: 'Oleksandr Usyk', fighter_id: aId });
  const dup =
    (await api.call('POST', '/api/fighters', { first_name: 'O.', last_name: 'Usyk' })).json.id;
  assertEquals(
    (await api.call('POST', `/api/fighters/${dup}/merge/${aId}?records=add`)).status,
    200,
  );
  assertEquals(getBout(api.db, boutId)!.a_tbrb_rank, 0);
});

// The history tool (task 13). The saved capture is archive.org's copy of the
// board's page on 2024-06-14, as archive.org shows it.
const FIXTURES = new URL('../fixtures/tbrb/', import.meta.url);
const june = Deno.readTextFileSync(new URL('archive-2024-06-14.html', FIXTURES));
const dates = (api: Api) =>
  (api.db.prepare('SELECT DISTINCT snapshot_date AS d FROM tbrb_snapshot ORDER BY d').all() as {
    d: string;
  }[]).map((r) => r.d);

// A test's fetch answers from a table of addresses instead of the network.
async function withFetch(pages: Record<string, string>, work: () => Promise<void>) {
  const real = globalThis.fetch;
  globalThis.fetch = (input: RequestInfo | URL) => {
    const page = pages[String(input)];
    return Promise.resolve(
      page === undefined ? new Response('not found', { status: 404 }) : new Response(page),
    );
  };
  try {
    await work();
  } finally {
    globalThis.fetch = real;
  }
}

Deno.test('a pasted page is previewed with nothing stored, then filed as the preview said', async () => {
  const api = testApi();
  storeChangedLists(api.db, live, '2026-11-28');
  const preview = await api.call('POST', '/api/tbrb/snapshots/preview', {
    date: '2024-06-14',
    html: june,
  });
  assertEquals(preview.status, 200);
  deepStrictEqual(dates(api), ['2026-11-28']);
  assertEquals(preview.json.date, '2024-06-14');
  assertEquals(preview.json.html, june);
  assertEquals(preview.json.classes.length, 17);
  const heavy = preview.json.classes[0];
  deepStrictEqual(
    [heavy.weight_class_id, heavy.stored, heavy.compared_with, heavy.rows[0], heavy.rows[1]],
    [
      HEAVYWEIGHT,
      true,
      null,
      { rank: 0, name: 'Oleksandr Usyk', fighter_id: null },
      { rank: 1, name: 'Tyson Fury', fighter_id: null },
    ],
  );
  const { html: _, ...report } = preview.json;
  const filed = await api.call('POST', '/api/tbrb/snapshots', { date: '2024-06-14', html: june });
  assertEquals(filed.status, 200);
  deepStrictEqual(filed.json, report);
  deepStrictEqual(dates(api), ['2024-06-14', '2026-11-28']);
});

Deno.test('a past page filed gives a bout fought after it each ranked side’s rank', async () => {
  const api = testApi();
  const { aId, bId, boutId } = await usykFury(api);
  insertAlias(api.db, aId, 'Oleksandr Usyk');
  insertAlias(api.db, bId, 'Tyson Fury');
  // Scored before any list was filed: both unranked on the night, for now.
  await finalise(api, boutId, { decision_type: 'SD', winner: 'A' });
  assertEquals(getBout(api.db, boutId)!.a_tbrb_rank, null);
  // The June page filed as the list standing from 2024-05-01, before the fight on the 18th.
  const res = await api.call('POST', '/api/tbrb/snapshots', { date: '2024-05-01', html: june });
  assertEquals(res.json.reread, 2);
  const bout = (await api.call('GET', `/api/bouts/${boutId}`)).json;
  deepStrictEqual([bout.a_tbrb_rank, bout.b_tbrb_rank], [0, 1]);
  // Filed after the fight instead, it governs no bout of theirs.
  const later = testApi();
  const ids = await usykFury(later);
  insertAlias(later.db, ids.aId, 'Oleksandr Usyk');
  await finalise(later, ids.boutId, { decision_type: 'SD', winner: 'A' });
  await later.call('POST', '/api/tbrb/snapshots', { date: '2024-06-14', html: june });
  assertEquals(getBout(later.db, ids.boutId)!.a_tbrb_rank, null);
});

Deno.test('a page named by its address is fetched, read and filed', async () => {
  const api = testApi();
  const url = 'https://web.archive.org/web/20240614112236/https://tbrb.org/rankings';
  await withFetch({ [url]: june }, async () => {
    const preview = await api.call('POST', '/api/tbrb/snapshots/preview', {
      date: '2024-06-14',
      url,
    });
    assertEquals(preview.status, 200);
    assertEquals(preview.json.html, june);
    const filed = await api.call('POST', '/api/tbrb/snapshots', { date: '2024-06-14', url });
    assertEquals(filed.status, 200);
  });
  deepStrictEqual(dates(api), ['2024-06-14']);
});

Deno.test('a page that cannot be had or read is refused, and nothing is stored', async () => {
  const api = testApi();
  const file = (body: unknown) => api.call('POST', '/api/tbrb/snapshots', body);
  const misprinted = Deno.readTextFileSync(new URL('archive-2023-01-24.html', FIXTURES));
  const maintenance = Deno.readTextFileSync(new URL('maintenance.html', FIXTURES));
  // A page the parser does not read: the reason is the parser's.
  const bad = await file({ date: '2023-01-24', html: misprinted });
  assertEquals(bad.status, 400);
  match(bad.json.error, /JUNIOR WELTERweight .* do not run in order/);
  assertEquals(
    (await file({ date: '2023-01-24', html: maintenance })).json.error,
    'the page has no TBRB lists',
  );
  // The body's shape, the date, the address.
  for (
    const body of [
      { date: '2024-06-14' },
      { date: '2024-06-14', html: '' },
      { date: '2024-06-31', html: june },
      { date: '2024-06-14', html: june, url: 'https://tbrb.org/' },
      { date: '2024-06-14', url: 'ftp://tbrb.org/rankings' },
      { date: '2024-06-14', url: 'not an address' },
    ]
  ) {
    assertEquals((await file(body)).status, 400, JSON.stringify(body).slice(0, 80));
  }
  const after = await file({ date: '2999-01-01', html: june });
  deepStrictEqual([after.status, after.json.error], [400, '2999-01-01 is after today']);
  // An address that does not answer 200.
  await withFetch({}, async () => {
    const gone = await file({ date: '2024-06-14', url: 'https://web.archive.org/web/1/x' });
    deepStrictEqual([gone.status, gone.json.error], [
      502,
      'https://web.archive.org/web/1/x answered 404',
    ]);
  });
  assertEquals(count(api), 0);
});

Deno.test('the filings are listed with the address each page was read from', async () => {
  const api = testApi();
  const url = 'https://web.archive.org/web/20240614112236/https://tbrb.org/rankings';
  await withFetch({ [url]: june }, async () => {
    await api.call('POST', '/api/tbrb/snapshots', { date: '2024-06-14', url });
  });
  // Pasted, saying where it came from, as the page sends a previewed address.
  const pasted = await api.call('POST', '/api/tbrb/snapshots', {
    date: '2024-07-01',
    html: june,
    source: 'https://web.archive.org/web/20240701000000/https://tbrb.org/rankings',
  });
  assertEquals(pasted.status, 200);
  await api.call('POST', '/api/tbrb/snapshots', { date: '2024-05-01', html: june });
  // A preview is not a filing, with a source or without; nor is a refused one.
  await api.call('POST', '/api/tbrb/snapshots/preview', { date: '2024-08-01', html: june });
  const previewed = await api.call('POST', '/api/tbrb/snapshots/preview', {
    date: '2024-08-01',
    html: june,
    source: url,
  });
  assertEquals(previewed.status, 200);
  assertEquals(
    (await api.call('POST', '/api/tbrb/snapshots/preview', {
      date: '2024-08-01',
      html: june,
      source: 'ftp://x/y',
    })).status,
    400,
  );
  assertEquals(
    (await api.call('POST', '/api/tbrb/snapshots', { date: '2024-08-01', url, source: url }))
      .status,
    400,
  );
  const bad = await api.call('POST', '/api/tbrb/snapshots', {
    date: '2024-08-01',
    html: june,
    source: 'not an address',
  });
  assertEquals(bad.status, 400);
  const res = await api.call('GET', '/api/tbrb/filings');
  assertEquals(res.status, 200);
  deepStrictEqual(
    res.json.map((f: { snapshot_date: string; source: string | null; stored: number }) => [
      f.snapshot_date,
      f.source,
      f.stored,
    ]),
    [
      // By the date filed under; filed third, it took over the lists of 2024-06-14.
      ['2024-05-01', null, 17],
      ['2024-06-14', url, 17],
      // The same page again changed nothing, and is still listed.
      ['2024-07-01', 'https://web.archive.org/web/20240701000000/https://tbrb.org/rankings', 0],
    ],
  );
  assertEquals(typeof res.json[0].filed_at, 'string');
});

// The back-fill script's re-read (task 13): a rank left behind by a list
// stored without one, put right; everything already right, left.
Deno.test('the back-fill re-reads every bout’s rank from the lists stored now', async () => {
  const api = testApi();
  const { aId, bId, boutId } = await usykFury(api);
  await finalise(api, boutId, { decision_type: 'SD', winner: 'A' });
  // A bout never saved has no snapshot, and no rank to read.
  const unsaved = (await usykFury(api)).boutId;
  // Rows stored the way an import might, with no re-read after them.
  for (const [rank, name, id] of [[0, 'Oleksandr Usyk', aId], [1, 'Tyson Fury', bId]] as const) {
    insertTbrbRow(api.db, {
      snapshot_date: '2024-05-01',
      weight_class_id: HEAVYWEIGHT,
      rank,
      fighter_name: name,
      fighter_id: id,
    });
  }
  assertEquals(getBout(api.db, boutId)!.a_tbrb_rank, null);
  assertEquals(rereadEveryRank(api.db), 2);
  deepStrictEqual([getBout(api.db, boutId)!.a_tbrb_rank, getBout(api.db, boutId)!.b_tbrb_rank], [
    0,
    1,
  ]);
  assertEquals(getBout(api.db, unsaved)!.a_tbrb_rank, null);
  // Run again, nothing is left to change.
  assertEquals(rereadEveryRank(api.db), 0);
});

// The board's own text archive (D190): its months, and a month's text filed.
const archivePage = Deno.readTextFileSync(
  new URL('rankings-archive-2026-12-01.html', FIXTURES),
);

Deno.test('the archive is answered month by month, each readable or with why not', async () => {
  const api = testApi();
  await withFetch({ 'https://tbrb.org/rankings-archive': archivePage }, async () => {
    const res = await api.call('GET', '/api/tbrb/archive');
    assertEquals(res.status, 200);
    assertEquals(res.json.length, 133);
    deepStrictEqual(
      [res.json[0].title, res.json[0].date, res.json[0].error, res.json[0].source],
      [
        '9 October 2023',
        '2023-10-09',
        null,
        'https://tbrb.org/rankings-archive#9%20October%202023',
      ],
    );
    assertEquals(res.json.filter((m: { error: string | null }) => m.error === null).length, 115);
    match(
      res.json.find((m: { title: string }) => m.title === '11 February 2020').error,
      /"eavyweight"/,
    );
  });
  // tbrb.org not answering.
  await withFetch({}, async () => {
    assertEquals((await api.call('GET', '/api/tbrb/archive')).status, 502);
  });
});

Deno.test('a month’s text is previewed and filed, and the log says if it was corrected', async () => {
  const api = testApi();
  let months: { title: string; date: string; text: string }[] = [];
  await withFetch({ 'https://tbrb.org/rankings-archive': archivePage }, async () => {
    months = (await api.call('GET', '/api/tbrb/archive')).json;
  });
  const october = months.find((m) => m.title === '9 October 2023')!;
  const preview = await api.call('POST', '/api/tbrb/snapshots/preview', {
    date: october.date,
    text: october.text,
    month: october.title,
  });
  assertEquals(preview.status, 200);
  assertEquals(preview.json.html, null);
  assertEquals(preview.json.classes.filter((c: { stored: boolean }) => c.stored).length, 17);
  assertEquals(count(api), 0);
  const filed = await api.call('POST', '/api/tbrb/snapshots', {
    date: october.date,
    text: october.text,
    month: october.title,
    edited: false,
  });
  assertEquals(filed.status, 200);
  // A month the board misprinted is refused as written, and filed as corrected.
  const february = months.find((m) => m.title === '11 February 2020')!;
  const refused = await api.call('POST', '/api/tbrb/snapshots', {
    date: february.date,
    text: february.text,
    month: february.title,
  });
  assertEquals(refused.status, 400);
  match(refused.json.error, /"eavyweight"/);
  const corrected = await api.call('POST', '/api/tbrb/snapshots', {
    date: february.date,
    text: february.text.replace(/^eavyweight$/m, 'Heavyweight'),
    month: february.title,
    edited: true,
  });
  assertEquals(corrected.status, 200);
  deepStrictEqual(
    (await api.call('GET', '/api/tbrb/filings')).json.map((
      f: { snapshot_date: string; source: string; edited: number },
    ) => [f.snapshot_date, f.source, f.edited]),
    [
      ['2020-02-11', 'https://tbrb.org/rankings-archive#11%20February%202020', 1],
      ['2023-10-09', 'https://tbrb.org/rankings-archive#9%20October%202023', 0],
    ],
  );
  // A text body takes its month's title, and no address or page beside it.
  for (
    const body of [
      { date: october.date, text: october.text },
      { date: october.date, text: october.text, month: october.title, source: 'https://x/' },
    ]
  ) {
    assertEquals((await api.call('POST', '/api/tbrb/snapshots', body)).status, 400);
  }
});
