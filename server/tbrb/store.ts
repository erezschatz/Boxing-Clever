// Parsed TBRB lists stored under a date, only where a class's list changed
// (TBRB.md). The daily run stores the page as it is that day (task 12); the
// history tool files a page from the past under the date it is given (task
// 13). Both go through `storeClass` below, so a list is one list whichever
// way it came.
//
// A class's lists are one dated list per change, not one per day. A list is
// the same as another when it names the same fighters at the same ranks,
// champion (rank 0) included: a title falling vacant is a change. A list is
// compared with the class's last list before its date and stored only if it
// differs. A list already stored under that very date is replaced, and if the
// new one is the same as the list before, that day's simply goes (D169). A
// list filed in the past may make the class's next list a copy of it: that
// later copy goes, since the change it recorded happened on the earlier date
// (D182).
// The daily run refuses a date before a class's latest list; filing the past
// is the history tool's.
//
// A name links to a fighter only through an exact alias (D14); every other
// name is stored unlinked, for the user to link once. Every bout of a class
// whose lists changed, dated on or after the change, has its copied rank read
// again (D171).
import { type Database, rehearse, transaction } from '../db/connection.ts';
import { findFighterIdByAlias } from '../db/fighter-alias.ts';
import { insertTbrbFiling } from '../db/tbrb-filing.ts';
import {
  deleteTbrbSnapshot,
  insertTbrbRow,
  latestTbrbDate,
  listTbrbSnapshot,
  nextTbrbDate,
} from '../db/tbrb-snapshot.ts';
import { listWeightClasses } from '../db/weight-class.ts';
import type { TbrbList } from './parse.ts';
import { rereadRanks } from './reread.ts';

// What happened to one class's list.
type ClassStored = {
  stored: boolean; // the list is stored under the date
  replaced: boolean; // a different list stored under the same date is gone
  comparedWith: string | null; // the date of the list it was compared with
  dropped: string | null; // the date of a later list that was a copy of it, gone
  reread: number; // bout sides whose copied rank changed (D171)
};

function storeClass(db: Database, classId: number, list: TbrbList, date: string): ClassStored {
  const done: ClassStored = {
    stored: false,
    replaced: false,
    comparedWith: null,
    dropped: null,
    reread: 0,
  };
  const sameDay = listTbrbSnapshot(db, classId, date);
  if (sameDay.length > 0) {
    if (sameList(sameDay, list)) return { ...done, comparedWith: date };
    // Changed again the same day: that day's list goes, and the new one is
    // compared with the list before it, which it may simply restore.
    deleteTbrbSnapshot(db, classId, date);
    done.replaced = true;
  }
  const before = latestTbrbDate(db, classId, date) ?? null;
  done.comparedWith = before;
  if (!sameList(before === null ? [] : listTbrbSnapshot(db, classId, before), list)) {
    for (const row of list.rows) {
      insertTbrbRow(db, {
        snapshot_date: date,
        weight_class_id: classId,
        rank: row.rank,
        fighter_name: row.name,
        fighter_id: findFighterIdByAlias(db, row.name) ?? null,
      });
    }
    done.stored = true;
  }
  // The list now standing from this date, stored or not, may be what the
  // class's next list says too; that list recorded no change, so it goes.
  const after = nextTbrbDate(db, classId, date);
  if (after !== undefined && sameList(listTbrbSnapshot(db, classId, after), list)) {
    deleteTbrbSnapshot(db, classId, after);
    done.dropped = after;
  }
  // Every bout of the class from this date on stands on what is stored now.
  if (done.stored || done.replaced || done.dropped) {
    done.reread = rereadRanks(db, { weightClassId: classId, fromDate: date });
  }
  return done;
}

// A class is known by its limit (D163); Heavyweight's is null on both sides.
function classIdOf(db: Database): (list: TbrbList) => number {
  const classes = listWeightClasses(db);
  return (list) => {
    const found = classes.find((c) => c.lbs === list.lbs);
    if (!found) throw new Error(`TBRB: no weight class with the limit of ${list.heading}`);
    return found.id;
  };
}

// The daily run (task 12).
export type StoreReport = {
  stored: string[]; // the board's headings of the classes stored under the date
  unchanged: number;
  reread: number; // bout sides whose copied rank changed (D171)
};

export function storeChangedLists(db: Database, lists: TbrbList[], date: string): StoreReport {
  if (lists.length === 0) throw new Error('TBRB: no lists to store');
  const classOf = classIdOf(db);
  // All the classes or none: a run that fails half-way stores nothing.
  return transaction(db, () => {
    const report: StoreReport = { stored: [], unchanged: 0, reread: 0 };
    for (const list of lists) {
      const classId = classOf(list);
      // The daily run only adds the newest list; filing the past is the
      // history tool's.
      const newest = latestTbrbDate(db, classId, '9999-12-31');
      if (newest !== undefined && newest > date) {
        throw new Error(`TBRB: ${list.heading} already has a list dated ${newest}, after ${date}`);
      }
      const done = storeClass(db, classId, list, date);
      if (done.stored) report.stored.push(list.heading);
      else report.unchanged += 1;
      report.reread += done.reread;
    }
    return report;
  });
}

// The history tool (task 13): a page from the past, filed under its date.
export type FiledClass = {
  weight_class_id: number;
  heading: string; // as the board wrote it
  stored: boolean;
  replaced: boolean;
  compared_with: string | null;
  dropped: string | null;
  rows: { rank: number; name: string; fighter_id: number | null }[];
};
export type FileReport = { date: string; classes: FiledClass[]; reread: number };

function fileWork(db: Database, lists: TbrbList[], date: string): FileReport {
  if (lists.length === 0) throw new Error('TBRB: no lists to store');
  const classOf = classIdOf(db);
  const report: FileReport = { date, classes: [], reread: 0 };
  for (const list of lists) {
    const classId = classOf(list);
    const done = storeClass(db, classId, list, date);
    report.classes.push({
      weight_class_id: classId,
      heading: list.heading,
      stored: done.stored,
      replaced: done.replaced,
      compared_with: done.comparedWith,
      dropped: done.dropped,
      rows: list.rows.map((r) => ({
        rank: r.rank,
        name: r.name,
        fighter_id: findFighterIdByAlias(db, r.name) ?? null,
      })),
    });
    report.reread += done.reread;
  }
  return report;
}

// Files the lists under the date, all the classes or none, and logs the
// filing with the address it was read from (null when pasted), so the page
// can say which dates have been filed even where nothing was stored (D188),
// and whether its text was Erez's correction of the board's archive (D190).
export function fileLists(
  db: Database,
  lists: TbrbList[],
  date: string,
  from: { source?: string | null; edited?: boolean } = {},
): FileReport {
  return transaction(db, () => {
    const report = fileWork(db, lists, date);
    insertTbrbFiling(db, {
      snapshot_date: date,
      source: from.source ?? null,
      stored: report.classes.filter((c) => c.stored).length,
      removed: report.classes.filter((c) => c.replaced && !c.stored).length,
      dropped: report.classes.filter((c) => c.dropped).length,
      reread: report.reread,
      edited: from.edited ? 1 : 0,
      filed_at: new Date().toISOString(),
    });
    return report;
  });
}

// What filing the lists would do, with nothing left stored.
export function previewFileLists(db: Database, lists: TbrbList[], date: string): FileReport {
  return rehearse(db, () => fileWork(db, lists, date));
}

// Today on the machine's own clock: the day the user would have looked,
// wherever the laptop is (task 12). No list is filed after it.
export function today(): string {
  const now = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

function sameList(stored: { rank: number; fighter_name: string }[], list: TbrbList): boolean {
  return stored.length === list.rows.length &&
    stored.every((s, i) => s.rank === list.rows[i].rank && s.fighter_name === list.rows[i].name);
}
