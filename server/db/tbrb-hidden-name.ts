// tbrb_hidden_name: the TBRB names Erez has marked as no fighter of his,
// kept off the linking page's list (D172). The mark only: the name's
// ranking rows stay in tbrb_snapshot, untouched.
import type { Database } from './connection.ts';

export function hideTbrbName(db: Database, name: string): void {
  db.prepare('INSERT OR IGNORE INTO tbrb_hidden_name (name) VALUES (?)').run(name);
}

export function unhideTbrbName(db: Database, name: string): void {
  db.prepare('DELETE FROM tbrb_hidden_name WHERE name = ?').run(name);
}
