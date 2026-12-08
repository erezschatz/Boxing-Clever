// Opening the one SQLite file (D4). Every db module takes the handle this
// returns; nothing holds a global connection.
import { DatabaseSync } from 'node:sqlite';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export type Database = DatabaseSync;

// Relative to the repo, not the working directory: Atrium imports the chamber
// from its own tree (SETUP.md, "Environment").
const DEFAULT_PATH = new URL('../../data/boxing.db', import.meta.url);

// How long a writer waits for another process's write to finish (openDatabase).
export const BUSY_TIMEOUT_MS = 5000;

export function databasePath(): string {
  return Deno.env.get('BOXING_DB') ?? fileURLToPath(DEFAULT_PATH);
}

// Deno's node:sqlite refuses a path through a symlink such as Atrium's ("unable
// to open database file"; seen on the server, and on the Mac with a linked
// folder), and Atrium reaches the chamber through one: on the server
// ~/Atrium/core/chambers/boxing is a link to the checkout (SETUP.md, "Mounting
// in Atrium"), and the default path is relative to this module as imported
// through it. So a file is opened by its real path, a link to the file itself
// resolved too; a file not made yet, by its folder's real path, the folder
// having to be there as before (mod.ts and the migration make it).
// `:memory:` is passed as it is.
function realPath(path: string): string {
  if (path === ':memory:') return path;
  try {
    return Deno.realPathSync(path);
  } catch (err) {
    if (!(err instanceof Deno.errors.NotFound)) throw err;
    return join(Deno.realPathSync(dirname(path)), basename(path));
  }
}

export function openDatabase(path: string): Database {
  const db = new DatabaseSync(realPath(path));
  // SQLite leaves foreign keys off per connection unless asked; the schema's
  // cascades and the "fighter with bouts cannot be deleted" rule depend on it.
  db.exec('PRAGMA foreign_keys = ON');
  // More than one process writes the file: the chamber, and on the server the
  // daily TBRB run (SETUP.md, "TBRB daily scrape"), on the laptop the dev server
  // and the scripts. SQLite answers "database is locked" at once to a writer that
  // finds another mid-write unless told to wait; every write here is short, so a
  // second writer waits up to five seconds for the first to finish.
  db.exec(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS}`);
  return db;
}

// Runs `work` inside BEGIN/COMMIT, rolling back if it throws. Merge, the
// guarded bout delete and bout writes with their titles each need several
// tables to move together or not at all (SPEC Architecture). node:sqlite is
// synchronous, so `work` is too; nesting is not supported and not needed.
// IMMEDIATE takes the write lock at BEGIN, waiting for it under the busy
// timeout: a plain BEGIN takes it at the first write, and SQLite refuses a
// transaction that has read and then finds another process writing at once,
// without waiting, since waiting there could deadlock.
export function transaction<T>(db: Database, work: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

// Runs `work` inside BEGIN/ROLLBACK: whatever it writes is undone, and what
// it answers is what it would have done. The TBRB history tool shows a page's
// lists this way before they are filed (task 13), through the same code that
// files them (D183). `work` must not start a transaction of its own. It writes
// before it rolls back, so it begins as `transaction` does.
export function rehearse<T>(db: Database, work: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    return work();
  } finally {
    db.exec('ROLLBACK');
  }
}
