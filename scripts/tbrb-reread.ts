// The TBRB back-fill (TBRB.md, "History tool"; task 13): every classed bout's
// copied rank read again from the lists stored now (D171). Each filing and
// each link already re-reads the bouts it governs; this does all of them at
// once, after a run of filings or an import, so a rank stored before its
// list existed cannot be left behind.
//
//   deno task tbrb-reread                 into BOXING_DB or data/boxing.db
//   deno task tbrb-reread -- --dry-run    says how many would change, changes nothing
//
// The run migrates the database first, as the chamber does when it starts.
// The dry run writes nothing at all (D189): a database a migration behind is
// refused rather than migrated, and so is a path with no database at it,
// which opening would otherwise create. A side with no snapshot and a bout at
// a contracted weight have no rank to read and are left as they are.
import { parseArgs } from 'node:util';
import { databasePath, openDatabase, rehearse, transaction } from '../server/db/connection.ts';
import { migrate, pendingMigrations } from '../server/db/migrate.ts';
import { rereadEveryRank } from '../server/tbrb/reread.ts';

let migrated: number[] = [];
try {
  const { values } = parseArgs({
    // `deno task tbrb-reread -- --dry-run` hands the script the `--` too.
    args: Deno.args[0] === '--' ? Deno.args.slice(1) : Deno.args,
    options: { 'dry-run': { type: 'boolean' } },
  });
  const dryRun = values['dry-run'] === true;
  const path = databasePath();
  if (path !== ':memory:' && !exists(path)) throw new Error(`no database at ${path}`);
  const db = openDatabase(path);
  let changed: number;
  if (dryRun) {
    const pending = pendingMigrations(db);
    if (pending.length > 0) {
      throw new Error(
        `the database has not had migration ${pending.join(', ')}; ` +
          'run without --dry-run, or start the chamber, to apply it',
      );
    }
    changed = rehearse(db, () => rereadEveryRank(db));
  } else {
    migrated = migrate(db);
    changed = transaction(db, () => rereadEveryRank(db));
  }
  const ranks = changed === 1 ? '1 bout rank' : `${changed} bout ranks`;
  console.log(`tbrb-reread: ${ranks} ${dryRun ? 'would change; nothing changed' : 'changed'}`);
} catch (err) {
  const also = migrated.length > 0 ? ` (migration ${migrated.join(', ')} was applied)` : '';
  console.error(`tbrb-reread failed, no bout rank changed${also}: ${(err as Error).message}`);
  Deno.exit(1);
}

function exists(path: string): boolean {
  try {
    return Deno.statSync(path).isFile;
  } catch {
    return false;
  }
}
