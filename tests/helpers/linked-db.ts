// A database reached through a symlinked folder, for tests/db/linked.test.ts,
// as Atrium reaches the chamber's (SETUP.md, "Mounting in Atrium"). The test
// itself may not write, so it runs this file:
//
//   make            a temp dir holding real/ with db.sqlite (one table),
//                   link, a symlink to real/, and file.sqlite, a symlink to
//                   real/db.sqlite; prints the dir's path as JSON
//   write <path>    opens <path> with openDatabase and inserts 'through';
//                   prints "ok", or the error and exits 1
//   rows <path>     prints the table's values as JSON, opened with
//                   node:sqlite directly, so by the path as given
//   remove <dir>    deletes the temp dir
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { openDatabase } from '../../server/db/connection.ts';

const [mode, path] = Deno.args;

if (mode === 'make') {
  const dir = Deno.makeTempDirSync();
  Deno.mkdirSync(join(dir, 'real'));
  const db = new DatabaseSync(join(dir, 'real', 'db.sqlite'));
  db.exec('CREATE TABLE t (x TEXT)');
  db.close();
  Deno.symlinkSync(join(dir, 'real'), join(dir, 'link'));
  Deno.symlinkSync(join(dir, 'real', 'db.sqlite'), join(dir, 'file.sqlite'));
  console.log(JSON.stringify(dir));
} else if (mode === 'write') {
  try {
    const db = openDatabase(path);
    db.exec('CREATE TABLE IF NOT EXISTS t (x TEXT)');
    db.prepare('INSERT INTO t VALUES (?)').run('through');
    db.close();
    console.log('ok');
  } catch (err) {
    console.log(String(err));
    Deno.exit(1);
  }
} else if (mode === 'rows') {
  const db = new DatabaseSync(path);
  const rows = db.prepare('SELECT x FROM t').all() as { x: string }[];
  console.log(JSON.stringify(rows.map((r) => r.x)));
  db.close();
} else if (mode === 'remove') {
  Deno.removeSync(path, { recursive: true });
}
