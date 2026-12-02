// tbrb_snapshot: one row per ranked name per dated list; rank 0 is champion
// (TBRB.md). fighter_id is set only from an exact alias match (D14).
import type { Database } from './connection.ts';

export type TbrbSnapshotFields = {
  snapshot_date: string;
  weight_class_id: number;
  rank: number;
  fighter_name: string;
  fighter_id: number | null;
};
export type TbrbSnapshot = TbrbSnapshotFields & { id: number };

export function insertTbrbRow(db: Database, fields: TbrbSnapshotFields): number {
  const { lastInsertRowid } = db.prepare(
    `INSERT INTO tbrb_snapshot (snapshot_date, weight_class_id, rank, fighter_name, fighter_id)
     VALUES (:snapshot_date, :weight_class_id, :rank, :fighter_name, :fighter_id)`,
  ).run(fields);
  return Number(lastInsertRowid);
}

// One class's list exactly as stored for that date, champion first. Two
// names the board ranks equal come back in the page's order, the order they
// were stored in, so the same list always reads the same.
export function listTbrbSnapshot(
  db: Database,
  weightClassId: number,
  date: string,
): TbrbSnapshot[] {
  return db.prepare(
    'SELECT * FROM tbrb_snapshot WHERE weight_class_id = ? AND snapshot_date = ? ORDER BY rank, id',
  ).all(weightClassId, date) as TbrbSnapshot[];
}

// The date of one class's first list after `date`, if there is one: the list
// a list filed in the past may leave a copy of itself (task 13).
export function nextTbrbDate(
  db: Database,
  weightClassId: number,
  date: string,
): string | undefined {
  const row = db.prepare(
    `SELECT MIN(snapshot_date) AS next FROM tbrb_snapshot
     WHERE weight_class_id = ? AND snapshot_date > ?`,
  ).get(weightClassId, date);
  return (row?.next as string | null) ?? undefined;
}

// The date of one class's last list on or before `date`, if there is one: the
// list a new one is compared with before it is stored (TBRB.md).
export function latestTbrbDate(
  db: Database,
  weightClassId: number,
  date: string,
): string | undefined {
  const row = db.prepare(
    `SELECT MAX(snapshot_date) AS latest FROM tbrb_snapshot
     WHERE weight_class_id = ? AND snapshot_date <= ?`,
  ).get(weightClassId, date);
  return (row?.latest as string | null) ?? undefined;
}

// One class's list for one date, gone: a list that changed again the same
// day replaces that day's list.
export function deleteTbrbSnapshot(db: Database, weightClassId: number, date: string): number {
  return Number(
    db.prepare('DELETE FROM tbrb_snapshot WHERE weight_class_id = ? AND snapshot_date = ?')
      .run(weightClassId, date).changes,
  );
}

// The names on stored lists that link to no fighter, for the linking page
// (D14, D172): how many rows carry each, where it last stood (its latest
// list's date, class and rank) and whether it is hidden. The fighters it may
// be are suggested beside it by server/tbrb/suggest.ts (D173).
export type UnlinkedName = {
  name: string;
  rows: number;
  snapshot_date: string;
  weight_class_id: number;
  rank: number;
  hidden: boolean;
};

export function listUnlinkedNames(db: Database): UnlinkedName[] {
  const names = db.prepare(
    `SELECT s.fighter_name AS name, COUNT(*) AS rows,
            (h.name IS NOT NULL) AS hidden
     FROM tbrb_snapshot s LEFT JOIN tbrb_hidden_name h ON h.name = s.fighter_name
     WHERE s.fighter_id IS NULL
     GROUP BY s.fighter_name
     ORDER BY s.fighter_name`,
  ).all() as { name: string; rows: number; hidden: number }[];
  const latest = db.prepare(
    `SELECT snapshot_date, weight_class_id, rank FROM tbrb_snapshot
     WHERE fighter_name = ? AND fighter_id IS NULL
     ORDER BY snapshot_date DESC, rank LIMIT 1`,
  );
  return names.map((n) => {
    const at = latest.get(n.name) as {
      snapshot_date: string;
      weight_class_id: number;
      rank: number;
    };
    return {
      name: n.name,
      rows: n.rows,
      ...at,
      hidden: n.hidden === 1,
    };
  });
}

export function isUnlinkedTbrbName(db: Database, name: string): boolean {
  return db.prepare(
    'SELECT 1 FROM tbrb_snapshot WHERE fighter_name = ? AND fighter_id IS NULL LIMIT 1',
  ).get(name) !== undefined;
}

// Linking: every stored row with that name and no fighter is the fighter's.
export function linkTbrbName(db: Database, name: string, fighterId: number): number {
  return Number(
    db.prepare(
      'UPDATE tbrb_snapshot SET fighter_id = ? WHERE fighter_name = ? AND fighter_id IS NULL',
    ).run(fighterId, name).changes,
  );
}

// Each class's latest list, champion first, for GET /api/tbrb/current.
export function latestTbrbLists(db: Database): TbrbSnapshot[] {
  return db.prepare(
    `SELECT s.* FROM tbrb_snapshot s
     JOIN (
       SELECT weight_class_id, MAX(snapshot_date) AS latest FROM tbrb_snapshot
       GROUP BY weight_class_id
     ) l ON l.weight_class_id = s.weight_class_id AND l.latest = s.snapshot_date
     ORDER BY s.weight_class_id, s.rank, s.id`,
  ).all() as TbrbSnapshot[];
}

// Merge: rankings linked to the duplicate are the target's.
export function repointTbrbRows(db: Database, fromId: number, toId: number): number {
  return Number(
    db.prepare('UPDATE tbrb_snapshot SET fighter_id = ? WHERE fighter_id = ?').run(toId, fromId)
      .changes,
  );
}

export function listTbrbRowsForFighter(db: Database, fighterId: number): TbrbSnapshot[] {
  return db.prepare(
    'SELECT * FROM tbrb_snapshot WHERE fighter_id = ? ORDER BY snapshot_date, weight_class_id',
  ).all(fighterId) as TbrbSnapshot[];
}

// A fighter's standing now, for the fighter card: their rank on each class's
// latest list that names them, with that list's date. A class whose latest
// list leaves them off is not here: they are unranked in it (D25).
export type CurrentRank = { weight_class_id: number; rank: number; snapshot_date: string };

export function currentRanks(db: Database, fighterId: number): CurrentRank[] {
  return db.prepare(
    `SELECT s.weight_class_id, s.rank, s.snapshot_date FROM tbrb_snapshot s
     JOIN (
       SELECT weight_class_id, MAX(snapshot_date) AS latest FROM tbrb_snapshot
       GROUP BY weight_class_id
     ) l ON l.weight_class_id = s.weight_class_id AND l.latest = s.snapshot_date
     WHERE s.fighter_id = ?
     ORDER BY s.weight_class_id`,
  ).all(fighterId) as CurrentRank[];
}

// A fighter's standing in one class as of a date: their rank on that class's
// last list on or before it (0 champion), or null when not on it, or when
// no list is that old (D25, D58: a list dated that day counts; no age limit).
export function rankAsOf(
  db: Database,
  fighterId: number,
  weightClassId: number,
  date: string,
): number | null {
  const row = db.prepare(
    `SELECT rank FROM tbrb_snapshot
     WHERE weight_class_id = :cls AND fighter_id = :fighter AND snapshot_date = (
       SELECT MAX(snapshot_date) FROM tbrb_snapshot
       WHERE weight_class_id = :cls AND snapshot_date <= :date
     )`,
  ).get({ cls: weightClassId, fighter: fighterId, date });
  return (row?.rank as number | undefined) ?? null;
}

// Every day a list was stored, with how many classes' lists it holds, oldest
// first: what the history tool's month list shows beside the pages filed,
// since the daily run stores lists without a filing (tasks/filed-shows-stored-days.md).
export type StoredDay = { snapshot_date: string; classes: number };

export function listStoredDays(db: Database): StoredDay[] {
  return db.prepare(
    `SELECT snapshot_date, COUNT(DISTINCT weight_class_id) AS classes FROM tbrb_snapshot
     GROUP BY snapshot_date ORDER BY snapshot_date`,
  ).all() as StoredDay[];
}
