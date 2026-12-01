// tbrb_filing: the pages the TBRB history tool filed (task 13), one row per
// filing. The stored lists keep only changes, so a page that repeated the
// list before it leaves no list behind; this is the record that it was filed.
import type { Database } from './connection.ts';

export type TbrbFilingFields = {
  snapshot_date: string;
  source: string | null; // the address it was read from; null when pasted
  stored: number; // classes whose list was stored
  removed: number; // classes whose list under that date went, not replaced
  dropped: number; // classes whose later copy went
  reread: number; // bout ranks changed (D171)
  edited: number; // 1 when the text filed was Erez's correction of the archive's (D190)
  filed_at: string; // ISO timestamp
};
export type TbrbFiling = TbrbFilingFields & { id: number };

export function insertTbrbFiling(db: Database, fields: TbrbFilingFields): number {
  const { lastInsertRowid } = db.prepare(
    `INSERT INTO tbrb_filing
       (snapshot_date, source, stored, removed, dropped, reread, edited, filed_at)
     VALUES (:snapshot_date, :source, :stored, :removed, :dropped, :reread, :edited, :filed_at)`,
  ).run(fields);
  return Number(lastInsertRowid);
}

// Every filing, by the date it was filed under, then in the order filed.
export function listTbrbFilings(db: Database): TbrbFiling[] {
  return db.prepare('SELECT * FROM tbrb_filing ORDER BY snapshot_date, id').all() as TbrbFiling[];
}
