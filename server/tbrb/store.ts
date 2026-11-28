// Parsed TBRB lists stored under a date, only where a class's list changed
// (TBRB.md, "Current rankings"; task 12). The daily run stores the page as it
// is that day; a class whose list is the same as its last stored one stores
// nothing, so the table holds one dated list per change, not one per day.
//
// A list is the same when it names the same fighters at the same ranks,
// champion (rank 0) included: a title falling vacant is a change. The list it
// is compared with is the class's last on or before the date. A list that
// changed again the same day replaces that day's list, and one that changed
// back to the list before it leaves only that one (D169). A date before a
// class's latest list is refused: the daily run only adds the newest.
//
// A name links to a fighter only through an exact alias (D14); every other
// name is stored unlinked, for the user to link once. Every bout of a class
// whose list changed, dated on or after the change, has its copied rank read
// again (D171).
import { type Database, transaction } from '../db/connection.ts';
import { findFighterIdByAlias } from '../db/fighter-alias.ts';
import {
  deleteTbrbSnapshot,
  insertTbrbRow,
  latestTbrbDate,
  listTbrbSnapshot,
} from '../db/tbrb-snapshot.ts';
import { listWeightClasses } from '../db/weight-class.ts';
import type { TbrbList } from './parse.ts';
import { rereadRanks } from './reread.ts';

export type StoreReport = {
  stored: string[]; // the board's headings of the classes stored under the date
  unchanged: number;
  reread: number; // bout sides whose copied rank changed (D171)
};

export function storeChangedLists(db: Database, lists: TbrbList[], date: string): StoreReport {
  if (lists.length === 0) throw new Error('TBRB: no lists to store');
  // A class is known by its limit (D163); Heavyweight's is null on both sides.
  const classes = listWeightClasses(db);
  const classOf = (list: TbrbList) => {
    const found = classes.find((c) => c.lbs === list.lbs);
    if (!found) throw new Error(`TBRB: no weight class with the limit of ${list.heading}`);
    return found.id;
  };

  // All the classes or none: a run that fails half-way stores nothing.
  return transaction(db, () => {
    const report: StoreReport = { stored: [], unchanged: 0, reread: 0 };
    for (const list of lists) {
      const classId = classOf(list);
      // The daily run only adds the newest list. A date before a class's
      // latest list would leave that later list a copy of this one, or this
      // one a copy of the list before it: filing the past is task 13's.
      const newest = latestTbrbDate(db, classId, '9999-12-31');
      if (newest !== undefined && newest > date) {
        throw new Error(`TBRB: ${list.heading} already has a list dated ${newest}, after ${date}`);
      }
      if (newest === date) {
        if (sameList(listTbrbSnapshot(db, classId, date), list)) {
          report.unchanged += 1;
          continue;
        }
        // Changed again the same day: that day's list goes, and the new one
        // is compared with the list before it, which it may simply restore.
        deleteTbrbSnapshot(db, classId, date);
      }
      const latest = latestTbrbDate(db, classId, date);
      const before = latest === undefined ? [] : listTbrbSnapshot(db, classId, latest);
      if (sameList(before, list)) {
        report.unchanged += 1;
        // A restored list changed the standing of the day's bouts back.
        if (newest === date) {
          report.reread += rereadRanks(db, { weightClassId: classId, fromDate: date });
        }
        continue;
      }
      for (const row of list.rows) {
        insertTbrbRow(db, {
          snapshot_date: date,
          weight_class_id: classId,
          rank: row.rank,
          fighter_name: row.name,
          fighter_id: findFighterIdByAlias(db, row.name) ?? null,
        });
      }
      report.stored.push(list.heading);
      // The new list is the class's newest, so it governs every bout of the
      // class from its date on.
      report.reread += rereadRanks(db, { weightClassId: classId, fromDate: date });
    }
    return report;
  });
}

function sameList(stored: { rank: number; fighter_name: string }[], list: TbrbList): boolean {
  return stored.length === list.rows.length &&
    stored.every((s, i) => s.rank === list.rows[i].rank && s.fighter_name === list.rows[i].name);
}
