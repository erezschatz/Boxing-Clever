// Two processes on one database file, for tests/db/busy.test.ts. The test
// itself may not write, so each side is a `deno run` of this file:
//
//   make                 a fresh temp dir holding db.sqlite with one table; prints its path
//   hold <path> <ms>     takes the write lock, writes 'held', prints "holding",
//                        keeps the lock <ms> milliseconds, commits, and prints
//                        "released <time>", the clock in ms just before the commit
//   write <path>         in `transaction`, reads the table, then writes 'waited';
//                        prints "ok <asked> <got>", the clock just before it asked
//                        for the lock and once inside the transaction, or the
//                        error and exits 1
//   rows <path>          prints the table's values as JSON
//   remove <dir>         deletes the temp dir
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { openDatabase, transaction } from '../../server/db/connection.ts';

const [mode, path, ms] = Deno.args;

// Blocks this thread, as a synchronous write does in the chamber.
const pause = (n: number) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, n);

if (mode === 'make') {
  const dir = Deno.makeTempDirSync();
  const db = new DatabaseSync(join(dir, 'db.sqlite'));
  db.exec('CREATE TABLE t (x TEXT)');
  db.close();
  console.log(JSON.stringify(dir));
} else if (mode === 'hold') {
  const db = openDatabase(path);
  let released = 0;
  transaction(db, () => {
    db.prepare('INSERT INTO t VALUES (?)').run('held');
    console.log('holding');
    pause(Number(ms));
    released = Date.now();
  });
  console.log(`released ${released}`);
  db.close();
} else if (mode === 'write') {
  const db = openDatabase(path);
  try {
    const asked = Date.now();
    let got = 0;
    transaction(db, () => {
      got = Date.now();
      db.prepare('SELECT count(*) FROM t').get();
      db.prepare('INSERT INTO t VALUES (?)').run('waited');
    });
    console.log(`ok ${asked} ${got}`);
  } catch (err) {
    console.log((err as Error).message);
    Deno.exit(1);
  }
} else if (mode === 'rows') {
  const db = new DatabaseSync(path);
  const rows = db.prepare('SELECT x FROM t ORDER BY rowid').all().map((r) => r.x);
  console.log(JSON.stringify(rows));
} else if (mode === 'remove') {
  Deno.removeSync(path, { recursive: true });
}
