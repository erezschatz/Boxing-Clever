// A bout's copied TBRB rank read again when something changes what it would
// be (D25, D171): a list stored for its class on a date that governs it, or
// one of its fighters' names linked. The rank is the one part of the as-of
// snapshot that is not fixed at first save (SPEC §7); the rest is never
// touched here. A side with no snapshot (a bout saved never, or one of v1's
// marked no_snapshot, D138) has no rank to read and stays as it is.
import type { Database } from '../db/connection.ts';
import { listRankedBouts, setSideTbrbRank } from '../db/bout.ts';
import { rankAsOf } from '../db/tbrb-snapshot.ts';
import { listWeightClasses } from '../db/weight-class.ts';

// Answers how many bout sides changed rank.
export function rereadRanks(
  db: Database,
  of: { fighterId: number } | { weightClassId: number; fromDate: string },
): number {
  let changed = 0;
  for (const bout of listRankedBouts(db, of)) {
    for (const side of ['a', 'b'] as const) {
      if (!(side === 'a' ? bout.a_snapshot : bout.b_snapshot)) continue;
      const fighter = side === 'a' ? bout.fighter_a_id : bout.fighter_b_id;
      const rank = rankAsOf(db, fighter, bout.weight_class_id, bout.date);
      if (rank !== (side === 'a' ? bout.a_tbrb_rank : bout.b_tbrb_rank)) {
        setSideTbrbRank(db, bout.id, side, rank);
        changed += 1;
      }
    }
  }
  return changed;
}

// Every classed bout's copied rank read again from the lists stored now, as
// the back-fill script does (task 13): what each filing and link already
// does for the bouts it governs, done for all of them at once, so any rank
// left behind by an earlier store, link or import is put right. Answers how
// many bout sides changed rank.
export function rereadEveryRank(db: Database): number {
  let changed = 0;
  for (const cls of listWeightClasses(db)) {
    changed += rereadRanks(db, { weightClassId: cls.id, fromDate: '0000-01-01' });
  }
  return changed;
}
