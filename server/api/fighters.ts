// /api/fighters: who they are, their record, their history as witnessed, and
// merging a duplicate into the fighter it duplicates (SPEC API).
import { type Context, Hono } from 'hono';
import { z } from 'zod';
import { transaction } from '../db/connection.ts';
import {
  deleteFighter,
  type Fighter,
  getFighter,
  insertFighter,
  listFighters,
  setFighterRecord,
  updateFighter,
} from '../db/fighter.ts';
import { listAliases, repointAliases } from '../db/fighter-alias.ts';
import {
  type Bout,
  countBoutsBetween,
  lastFinalisedDate,
  listBoutsForFighter,
  repointBoutFighter,
  setSideWeightAndColours,
} from '../db/bout.ts';
import {
  type CurrentRank,
  currentRanks,
  listTbrbRowsForFighter,
  repointTbrbRows,
} from '../db/tbrb-snapshot.ts';
import { rereadRanks } from '../tbrb/reread.ts';
import { listTitleLinesForFighter } from '../db/bout-title.ts';
import type { Database } from '../db/connection.ts';
import { titlesHeld } from '../rules/titles.ts';
import {
  countAdjustmentsBetween,
  listAdjustments,
  repointAdjustments,
} from '../db/record-adjustment.ts';
import { type FightRecord, mergedRecord } from '../rules/records.ts';
import { boutView } from './card.ts';
import { conflict, type GetDb, notFound, pathId, readBody } from './http.ts';

const count = z.int().nonnegative();
const optionalText = z.string().trim().min(1).nullable();

// The record is part of the body: a fighter arrives with the record they
// already have, and a typo in it is corrected by hand (D28). Afterwards
// finalise moves it (SPEC Scoring §6).
const fields = {
  first_name: z.string().trim().min(1),
  last_name: z.string().trim().min(1),
  nickname: optionalText,
  colors: optionalText,
  weight: z.number().positive().nullable(),
  weight_unit: z.enum(['lbs', 'kg', 'st']).nullable(),
  won: count,
  lost: count,
  draws: count,
  nc: count,
  kos: count,
};

// A weight means nothing without its unit, and a unit nothing without a weight.
const weightHasUnit = (f: { weight?: number | null; weight_unit?: string | null }) =>
  (f.weight == null) === (f.weight_unit == null);
const weightIssue = { message: 'weight and weight_unit go together', path: ['weight_unit'] };

export const fighterSchema = z.strictObject({
  first_name: fields.first_name,
  last_name: fields.last_name,
  nickname: fields.nickname.default(null),
  colors: fields.colors.default(null),
  weight: fields.weight.default(null),
  weight_unit: fields.weight_unit.default(null),
  won: count.default(0),
  lost: count.default(0),
  draws: count.default(0),
  nc: count.default(0),
  kos: count.default(0),
}).refine(weightHasUnit, weightIssue);

// PATCH sends what changed; the check that needs both weight fields runs on
// the merged row, in the handler.
const fighterPatchSchema = z.strictObject(fields).partial();

type FighterBody = z.infer<typeof fighterSchema>;

function save(db: GetDb, id: number | null, f: FighterBody, boutId: number | null = null): number {
  const identity = {
    first_name: f.first_name,
    last_name: f.last_name,
    nickname: f.nickname,
    colors: f.colors,
    weight: f.weight,
    weight_unit: f.weight_unit,
  };
  const record = { won: f.won, lost: f.lost, draws: f.draws, nc: f.nc, kos: f.kos };
  return transaction(db(), () => {
    let fighterId = id;
    if (fighterId === null) fighterId = insertFighter(db(), identity);
    else {
      updateFighter(db(), fighterId, identity);
      if (boutId !== null) mendTonight(db(), fighterId, boutId, identity);
    }
    setFighterRecord(db(), fighterId, record);
    return fighterId;
  });
}

// A weight or colours mended on the fighter from a bout's dialog (PATCH
// with ?bout=) reach that bout's snapshot while it is a draft (D194, which
// amends D32), so a weight typed wrong before the first save is not kept for
// good. Only when the bout is theirs, not marked no_snapshot, their side was
// taken, and no later bout of theirs has been saved or finalised: the
// fighter's row is then how they stood that night. A later bout not yet
// saved does not count, nor does a bout still being set up, which has no id
// to send. The record and rank stay as first taken (§7).
function mendTonight(
  db: Database,
  fighterId: number,
  boutId: number,
  f: { weight: number | null; weight_unit: Fighter['weight_unit']; colors: string | null },
) {
  const bouts = listBoutsForFighter(db, fighterId);
  const at = bouts.findIndex((b) => b.id === boutId);
  if (at < 0) return; // not theirs
  const taken = (b: Bout) => (b.fighter_a_id === fighterId ? b.a_won : b.b_won) !== null;
  const bout = bouts[at];
  if (bout.is_draft === 0 || bout.no_snapshot === 1 || !taken(bout)) return;
  if (bouts.slice(at + 1).some((b) => taken(b) || b.is_draft === 0)) return;
  setSideWeightAndColours(db, bout.id, bout.fighter_a_id === fighterId ? 'a' : 'b', {
    weight: f.weight,
    weight_unit: f.weight_unit,
    colors: f.colors,
  });
}

const nameOf = (f: Fighter) => `${f.first_name} ${f.last_name}`;
const recordOf = (f: FightRecord): FightRecord => ({
  won: f.won,
  lost: f.lost,
  draws: f.draws,
  nc: f.nc,
  kos: f.kos,
});

// What merging :id into :targetId does, or why it cannot (D31, D178). The
// merged record is that of whichever of the two fought last, which already
// counts the other's fights; the other's is dropped, and nothing is added.
type MergePlan =
  | { ok: false; response: Response }
  | { ok: true; preview: MergePreview; dupId: number; targetId: number };

// The wire shape of a merge's preview and answer (front/merge-form.ts).
export type MergePreview = {
  duplicate: { id: number; name: string; record: FightRecord; last_fought: string | null };
  target: {
    id: number;
    name: string;
    before: FightRecord;
    after: FightRecord;
    last_fought: string | null;
  };
  record_from: 'target' | 'duplicate'; // whose record the target ends with
  bouts: number;
  finalised_bouts: number;
  aliases: number;
  tbrb_rows: number;
  kept_results: number;
};

function mergePlan(c: Context, db: GetDb): MergePlan {
  const dupId = pathId(c);
  const targetId = pathId(c, 'targetId');
  const dup = dupId && getFighter(db(), dupId);
  const target = targetId && getFighter(db(), targetId);
  if (!dupId || !dup) return { ok: false, response: notFound(c, 'fighter') };
  if (!targetId || !target) return { ok: false, response: notFound(c, 'target fighter') };
  if (dupId === targetId) {
    return {
      ok: false,
      response: c.json({ error: 'a fighter cannot be merged into itself' }, 400),
    };
  }
  // The same person cannot have fought themself; two who met are two people,
  // whether the fight is still here or was deleted and its result kept (D62).
  if (
    countBoutsBetween(db(), dupId, targetId) + countAdjustmentsBetween(db(), dupId, targetId) > 0
  ) {
    return {
      ok: false,
      response: conflict(c, 'these fighters fought each other, so they are not the same fighter'),
    };
  }
  const bouts = listBoutsForFighter(db(), dupId);
  // A kept result (D57) is a fight the record counts, so it dates the record
  // as a finalised bout does; its row moves to the target with the merge.
  const kept = listAdjustments(db(), dupId);
  const lastFought = (id: number, adjustments: { bout_date: string }[]) =>
    [lastFinalisedDate(db(), id), ...adjustments.map((k) => k.bout_date)]
      .filter((d): d is string => d !== null)
      .reduce<string | null>((last, d) => (last === null || d > last ? d : last), null);
  const targetSide = {
    record: recordOf(target),
    lastFought: lastFought(target.id, listAdjustments(db(), target.id)),
  };
  const dupSide = { record: recordOf(dup), lastFought: lastFought(dup.id, kept) };
  const merged = mergedRecord(targetSide, dupSide);
  const preview: MergePreview = {
    duplicate: {
      id: dup.id,
      name: nameOf(dup),
      record: dupSide.record,
      last_fought: dupSide.lastFought,
    },
    target: {
      id: target.id,
      name: nameOf(target),
      before: targetSide.record,
      after: merged.record,
      last_fought: targetSide.lastFought,
    },
    record_from: merged.from,
    bouts: bouts.length,
    finalised_bouts: bouts.filter((b) => b.is_draft === 0).length,
    aliases: listAliases(db(), dupId).length,
    tbrb_rows: listTbrbRowsForFighter(db(), dupId).length,
    kept_results: kept.length,
  };
  return { ok: true, preview, dupId, targetId };
}

// GET /fighters/:id/standing's answer (front/api.ts imports it as a type).
export type Standing = { titles: number[]; tbrb: CurrentRank[] };

function standingOf(db: Database, id: number): Standing {
  return {
    titles: titlesHeld(id, listTitleLinesForFighter(db, id)),
    tbrb: currentRanks(db, id),
  };
}

export function fighterRoutes(db: GetDb): Hono {
  const routes = new Hono();

  routes.get('/', (c) => c.json(listFighters(db())));

  routes.post('/', async (c) => {
    const body = await readBody(c, fighterSchema);
    if (!body.ok) return body.response;
    return c.json(getFighter(db(), save(db, null, body.data)), 201);
  });

  routes.get('/:id', (c) => {
    const id = pathId(c);
    const fighter = id && getFighter(db(), id);
    return fighter ? c.json(fighter) : notFound(c, 'fighter');
  });

  routes.patch('/:id', async (c) => {
    const id = pathId(c);
    const fighter = id && getFighter(db(), id);
    if (!id || !fighter) return notFound(c, 'fighter');
    const body = await readBody(c, fighterPatchSchema);
    if (!body.ok) return body.response;
    const merged: Fighter = { ...fighter, ...body.data };
    if (!weightHasUnit(merged)) {
      const issues = [{ code: 'custom', ...weightIssue }];
      return c.json({ error: 'invalid body', issues }, 400);
    }
    // ?bout= names the bout whose dialog the edit came from (D194).
    const boutParam = c.req.query('bout');
    const boutId = boutParam === undefined ? null : Number(boutParam);
    if (boutId !== null && !(Number.isInteger(boutId) && boutId > 0)) {
      return c.json({ error: 'bout is a bout id' }, 400);
    }
    save(db, id, merged, boutId);
    return c.json(getFighter(db(), id));
  });

  // Oldest first, each bout as GET /bouts/:id answers it, with both
  // fighters' as-of snapshot (SPEC §7, D34).
  routes.get('/:id/bouts', (c) => {
    const id = pathId(c);
    if (!id || !getFighter(db(), id)) return notFound(c, 'fighter');
    return c.json(listBoutsForFighter(db(), id).map((b) => boutView(db(), b.id)));
  });

  // Where the fighter stands now, for the fighter card: the titles they hold
  // as witnessed (SPEC Scoring §8) and their rank on each class's latest
  // TBRB list that names them (D25).
  routes.get('/:id/standing', (c) => {
    const id = pathId(c);
    if (!id || !getFighter(db(), id)) return notFound(c, 'fighter');
    return c.json(standingOf(db(), id));
  });

  // :id is the duplicate, :targetId the fighter it duplicates. GET says what
  // a merge would do; POST does it. Bouts, aliases, TBRB rows and kept
  // results (D57) move to the target and the duplicate is deleted, all in one
  // transaction or not at all (SPEC Testing, tier 3). The target ends with
  // the record of whichever of the two fought last (D178), which already
  // counts the other's fights. Every merge needs the user's ?records=add
  // (the approval of what it does to the record; the name is D31's), else
  // 409 with the preview.
  routes.get('/:id/merge/:targetId', (c) => {
    const plan = mergePlan(c, db);
    return plan.ok ? c.json(plan.preview) : plan.response;
  });

  routes.post('/:id/merge/:targetId', (c) => {
    const plan = mergePlan(c, db);
    if (!plan.ok) return plan.response;
    const { preview, dupId, targetId } = plan;
    if (c.req.query('records') !== 'add') {
      return c.json({
        error: 'approve what the merge does to the records with ?records=add',
        preview,
      }, 409);
    }
    transaction(db(), () => {
      repointBoutFighter(db(), dupId, targetId);
      repointAliases(db(), dupId, targetId);
      repointTbrbRows(db(), dupId, targetId);
      repointAdjustments(db(), dupId, targetId);
      // The target may now be on lists only the duplicate was linked to:
      // every bout of theirs, their own and the duplicate's, has its copied
      // rank read again (D171, D175).
      rereadRanks(db(), { fighterId: targetId });
      setFighterRecord(db(), targetId, preview.target.after);
      deleteFighter(db(), dupId);
    });
    return c.json(preview); // what was done: the preview, now carried out
  });

  return routes;
}
