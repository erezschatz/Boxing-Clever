// /api/tbrb: the stored TBRB lists, and the names on them that link to no
// fighter (TBRB.md; task 12). A name links to a fighter only when Erez links
// it here, which makes it that fighter's alias (D14); a name can be hidden
// instead, keeping its rows (D172). POST /snapshots, the history tool, is
// task 13's.
import { Hono } from 'hono';
import { z } from 'zod';
import { transaction } from '../db/connection.ts';
import { findFighterIdByAlias, insertAlias } from '../db/fighter-alias.ts';
import { getFighter, listFighters } from '../db/fighter.ts';
import { hideTbrbName, unhideTbrbName } from '../db/tbrb-hidden-name.ts';
import {
  isUnlinkedTbrbName,
  latestTbrbLists,
  linkTbrbName,
  listTbrbRowsForFighter,
  listUnlinkedNames,
  type UnlinkedName,
} from '../db/tbrb-snapshot.ts';
import { rereadRanks } from '../tbrb/reread.ts';
import { suggestFighters, type Suggestion } from '../tbrb/suggest.ts';
import { conflict, type GetDb, notFound, pathId, readBody } from './http.ts';

const nameSchema = z.string().min(1);
const linkSchema = z.strictObject({ name: nameSchema, fighter_id: z.number().int().positive() });
const hiddenSchema = z.strictObject({ name: nameSchema, hidden: z.boolean() });

// GET /names: each unlinked name with the fighters it may be (D173).
export type TbrbName = UnlinkedName & { suggestions: Suggestion[] };
// POST /names/link's answer.
export type LinkDone = { name: string; fighter_id: number; rows: number; reread: number };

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

  return routes;
}
