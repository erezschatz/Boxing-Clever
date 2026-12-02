// /api/tbrb: the stored TBRB lists, and the names on them that link to no
// fighter (TBRB.md; task 12). A name links to a fighter only when Erez links
// it here, which makes it that fighter's alias (D14); a name can be hidden
// instead, keeping its rows (D172). POST /snapshots is the history tool: a
// past page, pasted or fetched, filed under the date Erez gives it (task 13).
import { type Context, Hono } from 'hono';
import { z } from 'zod';
import { transaction } from '../db/connection.ts';
import { findFighterIdByAlias, insertAlias } from '../db/fighter-alias.ts';
import { getFighter, listFighters } from '../db/fighter.ts';
import { listTbrbFilings, type TbrbFiling } from '../db/tbrb-filing.ts';
import { hideTbrbName, unhideTbrbName } from '../db/tbrb-hidden-name.ts';
import {
  isUnlinkedTbrbName,
  latestTbrbLists,
  linkTbrbName,
  listStoredDays,
  listTbrbRowsForFighter,
  listUnlinkedNames,
  type StoredDay,
  type UnlinkedName,
} from '../db/tbrb-snapshot.ts';
import {
  ARCHIVE_URL,
  type ArchiveMonth,
  archiveSource,
  parseArchiveMonth,
  splitArchive,
} from '../tbrb/archive.ts';
import { fetchRankingsPage } from '../tbrb/fetch.ts';
import { parseRankings, type TbrbList } from '../tbrb/parse.ts';
import { rereadRanks } from '../tbrb/reread.ts';
import { fileLists, type FileReport, previewFileLists, today } from '../tbrb/store.ts';
import { suggestFighters, type Suggestion } from '../tbrb/suggest.ts';
import { conflict, type GetDb, notFound, pathId, readBody } from './http.ts';

const nameSchema = z.string().min(1);
const linkSchema = z.strictObject({ name: nameSchema, fighter_id: z.number().int().positive() });
const hiddenSchema = z.strictObject({ name: nameSchema, hidden: z.boolean() });
// A past page, pasted as its HTML or named by its address, and its date.
const pageSchema = z.union([
  // `source`, with pasted HTML: the address it was read from, for the log
  // of filings (D188); the page sends it when filing a page it fetched.
  z.strictObject({
    date: z.iso.date(),
    html: z.string().min(1),
    source: z.url({ protocol: /^https?$/ }).optional(),
  }),
  z.strictObject({ date: z.iso.date(), url: z.url({ protocol: /^https?$/ }) }),
  // A month of the board's text archive, as Erez read it, and whether he
  // corrected it (D190).
  z.strictObject({
    date: z.iso.date(),
    text: z.string().min(1),
    month: z.string().min(1).max(200), // its title in the archive
    edited: z.boolean().optional(),
  }),
]);

// GET /names: each unlinked name with the fighters it may be (D173).
export type TbrbName = UnlinkedName & { suggestions: Suggestion[] };
// POST /names/link's answer.
export type LinkDone = { name: string; fighter_id: number; rows: number; reread: number };

// POST /snapshots answers what it filed; /snapshots/preview what it would,
// with the page it read, which the page sends back to file exactly that; a
// month's text is the page's own already, so its `html` is null.
export type { FileReport };
export type FilePreview = FileReport & { html: string | null };
// GET /archive: the board's text archive by month, each with why it cannot
// be read as it stands, or null, and the source its filings are logged with
// (D190).
export type ArchiveMonthView = ArchiveMonth & { error: string | null; source: string };
export type { StoredDay, TbrbFiling };

export type TbrbClassList = {
  weight_class_id: number;
  snapshot_date: string;
  rows: { rank: number; fighter_name: string; fighter_id: number | null }[];
};

export function tbrbRoutes(db: GetDb): Hono {
  const routes = new Hono();

  // Each class's latest list, by class id; a class never stored is absent.
  routes.get('/current', (c) => {
    const lists: TbrbClassList[] = [];
    for (const row of latestTbrbLists(db())) {
      let list = lists.at(-1);
      if (list?.weight_class_id !== row.weight_class_id) {
        list = { weight_class_id: row.weight_class_id, snapshot_date: row.snapshot_date, rows: [] };
        lists.push(list);
      }
      list.rows.push({
        rank: row.rank,
        fighter_name: row.fighter_name,
        fighter_id: row.fighter_id,
      });
    }
    return c.json(lists);
  });

  // Every stored list that names the fighter, oldest first.
  routes.get('/fighters/:id', (c) => {
    const id = pathId(c);
    if (!id || !getFighter(db(), id)) return notFound(c, 'fighter');
    return c.json(
      listTbrbRowsForFighter(db(), id).map(({ snapshot_date, weight_class_id, rank }) => ({
        snapshot_date,
        weight_class_id,
        rank,
      })),
    );
  });

  // The unlinked names, each with the fighters it may be, exact matches
  // first (D173); the page joins the ids to names.
  routes.get('/names', (c) => {
    const fighters = listFighters(db());
    const names: TbrbName[] = listUnlinkedNames(db()).map((n) => ({
      ...n,
      suggestions: suggestFighters(n.name, fighters),
    }));
    return c.json(names);
  });

  // Linking a name: it becomes the fighter's alias, every stored row with it
  // is theirs, it is no longer hidden, and every bout of theirs has its
  // copied rank read again (D171). All of it or none.
  routes.post('/names/link', async (c) => {
    const body = await readBody(c, linkSchema);
    if (!body.ok) return body.response;
    const { name, fighter_id } = body.data;
    if (!getFighter(db(), fighter_id)) return notFound(c, 'fighter');
    if (!isUnlinkedTbrbName(db(), name)) return notFound(c, 'unlinked TBRB name');
    const owner = findFighterIdByAlias(db(), name);
    // An alias names one fighter (D19).
    if (owner !== undefined && owner !== fighter_id) {
      return conflict(c, `"${name}" is already another fighter's alias`);
    }
    const done = transaction(db(), () => {
      if (owner === undefined) insertAlias(db(), fighter_id, name);
      const rows = linkTbrbName(db(), name, fighter_id);
      unhideTbrbName(db(), name);
      return { rows, reread: rereadRanks(db(), { fighterId: fighter_id }) };
    });
    const answer: LinkDone = { name, fighter_id, ...done };
    return c.json(answer);
  });

  // Hiding a name, or showing it again: only the mark changes (D172).
  routes.put('/names/hidden', async (c) => {
    const body = await readBody(c, hiddenSchema);
    if (!body.ok) return body.response;
    const { name, hidden } = body.data;
    if (!isUnlinkedTbrbName(db(), name)) return notFound(c, 'unlinked TBRB name');
    if (hidden) hideTbrbName(db(), name);
    else unhideTbrbName(db(), name);
    return c.json({ name, hidden });
  });

  // The history tool (task 13). The preview reads the page and answers what
  // filing it would do, through the same code, leaving nothing stored; the
  // page is then filed by sending its HTML back.
  routes.post('/snapshots/preview', async (c) => {
    const page = await readPage(c);
    if (!page.ok) return page.response;
    const preview: FilePreview = {
      ...previewFileLists(db(), page.lists, page.date),
      html: page.html,
    };
    return c.json(preview);
  });

  routes.post('/snapshots', async (c) => {
    const page = await readPage(c);
    if (!page.ok) return page.response;
    return c.json(
      fileLists(db(), page.lists, page.date, { source: page.source, edited: page.edited }),
    );
  });

  // The board's text archive, cut into its months (D190); 502 if tbrb.org
  // does not answer.
  routes.get('/archive', async (c) => {
    let html: string;
    try {
      html = await fetchRankingsPage(ARCHIVE_URL);
    } catch (err) {
      return c.json({ error: (err as Error).message }, 502);
    }
    const months: ArchiveMonthView[] = splitArchive(html).map((m) => {
      const source = archiveSource(m.title);
      try {
        parseArchiveMonth(m.text);
        return { ...m, error: null, source };
      } catch (err) {
        return { ...m, error: (err as Error).message, source };
      }
    });
    return c.json(months);
  });

  // Every page filed, by the date filed under (D188).
  routes.get('/filings', (c) => c.json(listTbrbFilings(db())));

  // Every day a list was stored, however it was (tasks/filed-shows-stored-days.md).
  routes.get('/dates', (c) => c.json(listStoredDays(db())));

  return routes;
}

type Page =
  | {
    ok: true;
    date: string;
    html: string | null;
    source: string | null;
    edited: boolean;
    lists: TbrbList[];
  }
  | { ok: false; response: Response };

// The body, the page it names fetched, and the page read. A date after today
// would stand ahead of the daily run's lists, which only add the newest (D185); a
// page that cannot be fetched is 502; one the parser does not read, or that
// has no lists, is 400 with the parser's reason (D164).
async function readPage(c: Context): Promise<Page> {
  const body = await readBody(c, pageSchema);
  if (!body.ok) return body;
  const { date } = body.data;
  if (date > today()) {
    return { ok: false, response: c.json({ error: `${date} is after today` }, 400) };
  }
  if ('text' in body.data) {
    try {
      const lists = parseArchiveMonth(body.data.text);
      return {
        ok: true,
        date,
        html: null,
        source: archiveSource(body.data.month),
        edited: body.data.edited ?? false,
        lists,
      };
    } catch (err) {
      return { ok: false, response: c.json({ error: (err as Error).message }, 400) };
    }
  }
  let html: string;
  let source: string | null;
  if ('html' in body.data) {
    html = body.data.html;
    source = body.data.source ?? null;
  } else {
    source = body.data.url;
    try {
      html = await fetchRankingsPage(body.data.url);
    } catch (err) {
      return { ok: false, response: c.json({ error: (err as Error).message }, 502) };
    }
  }
  let lists: TbrbList[];
  try {
    lists = parseRankings(html);
  } catch (err) {
    return { ok: false, response: c.json({ error: (err as Error).message }, 400) };
  }
  if (lists.length === 0) {
    return { ok: false, response: c.json({ error: 'the page has no TBRB lists' }, 400) };
  }
  return { ok: true, date, html, source, edited: false, lists };
}
