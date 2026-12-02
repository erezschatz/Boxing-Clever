// /api/tbrb's history tool (task 13, tasks/tbrb-text-archive.md,
// tasks/filed-shows-stored-days.md): a past page or a month of the board's
// archive previewed and filed, the log of filings, the days lists were
// stored, and the back-fill's re-read. Tier 3: HTTP in, and what it leaves
// in the database. Split from tests/api/tbrb.test.ts at the ~400-line budget.
import { deepStrictEqual, match, strictEqual as assertEquals } from 'node:assert/strict';
import { getBout } from '../../server/db/bout.ts';
import { insertAlias } from '../../server/db/fighter-alias.ts';
import { insertTbrbRow } from '../../server/db/tbrb-snapshot.ts';
import { parseRankings, type TbrbList } from '../../server/tbrb/parse.ts';
import { rereadEveryRank } from '../../server/tbrb/reread.ts';
import { storeChangedLists } from '../../server/tbrb/store.ts';
import { type Api, finalise, HEAVYWEIGHT, testApi, usykFury } from '../helpers/api.ts';

const live = parseRankings(
  Deno.readTextFileSync(new URL('../fixtures/tbrb/tbrb-2026-11-28.html', import.meta.url)),
);
const withHeavy = (rows: TbrbList['rows']) =>
  live.map((l) => (l.lbs === null ? { ...l, rows } : l));
const count = (api: Api, where = '1') =>
  (api.db.prepare(`SELECT COUNT(*) AS n FROM tbrb_snapshot WHERE ${where}`).get() as { n: number })
    .n;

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

Deno.test('the days lists were stored are listed, each with its classes', async () => {
  const api = testApi();
  storeChangedLists(api.db, live, '2026-11-28');
  storeChangedLists(api.db, withHeavy(live[0].rows.slice(1)), '2026-12-01');
  await api.call('POST', '/api/tbrb/snapshots', { date: '2024-06-14', html: june });
  const res = await api.call('GET', '/api/tbrb/dates');
  assertEquals(res.status, 200);
  deepStrictEqual(res.json, [
    { snapshot_date: '2024-06-14', classes: 17 },
    { snapshot_date: '2026-11-28', classes: 17 },
    // The daily run's change of one class.
    { snapshot_date: '2026-12-01', classes: 1 },
  ]);
});
