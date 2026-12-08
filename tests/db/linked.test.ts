// The database reached through a symlinked folder (server/db/connection.ts):
// on the server Atrium imports the chamber through ~/Atrium/core/chambers/boxing,
// a link to the checkout, so the default path to data/boxing.db runs through it.
// Deno's node:sqlite refuses such a path, or a link to the file itself;
// openDatabase opens either all the same, and it is the one file, the same as
// by its real path. The test may not
// write, so tests/helpers/linked-db.ts makes the folder and does the writing.
import { deepStrictEqual, strictEqual as assertEquals } from 'node:assert/strict';
import { join } from 'node:path';

const helper = new URL('../helpers/linked-db.ts', import.meta.url).pathname;
const text = (b: Uint8Array) => new TextDecoder().decode(b);

async function run(args: string[]): Promise<{ code: number; out: string }> {
  const out = await new Deno.Command('deno', {
    args: ['run', '--allow-read', '--allow-write', '--allow-env', helper, ...args],
    stdout: 'piped',
    stderr: 'piped',
  }).output();
  return { code: out.code, out: (text(out.stdout) + text(out.stderr)).trim() };
}

async function withLinkedFolder(test: (dir: string) => Promise<void>) {
  const made = await run(['make']);
  assertEquals(made.code, 0, made.out);
  const dir = JSON.parse(made.out) as string;
  try {
    await test(dir);
  } finally {
    await run(['remove', dir]);
  }
}

Deno.test('a database whose folder is reached through a symlink opens, and is the file at the real path', async () => {
  await withLinkedFolder(async (dir) => {
    const wrote = await run(['write', join(dir, 'link', 'db.sqlite')]);
    assertEquals(wrote.code, 0, wrote.out);
    const rows = await run(['rows', join(dir, 'real', 'db.sqlite')]);
    deepStrictEqual(JSON.parse(rows.out), ['through']);
  });
});

Deno.test('a database not yet made, in a folder reached through a symlink, is made in the real folder', async () => {
  await withLinkedFolder(async (dir) => {
    const wrote = await run(['write', join(dir, 'link', 'new.sqlite')]);
    assertEquals(wrote.code, 0, wrote.out);
    const rows = await run(['rows', join(dir, 'real', 'new.sqlite')]);
    deepStrictEqual(JSON.parse(rows.out), ['through']);
  });
});

Deno.test('a database named by a symlink to the file itself opens, and is the file it links to', async () => {
  await withLinkedFolder(async (dir) => {
    const wrote = await run(['write', join(dir, 'file.sqlite')]);
    assertEquals(wrote.code, 0, wrote.out);
    const rows = await run(['rows', join(dir, 'real', 'db.sqlite')]);
    deepStrictEqual(JSON.parse(rows.out), ['through']);
  });
});

Deno.test('a database whose folder does not exist still fails to open', async () => {
  await withLinkedFolder(async (dir) => {
    const wrote = await run(['write', join(dir, 'missing', 'db.sqlite')]);
    assertEquals(wrote.code, 1, wrote.out);
  });
});

Deno.test('a database by its real path opens as before', async () => {
  await withLinkedFolder(async (dir) => {
    const wrote = await run(['write', join(dir, 'real', 'db.sqlite')]);
    assertEquals(wrote.code, 0, wrote.out);
    const rows = await run(['rows', join(dir, 'real', 'db.sqlite')]);
    deepStrictEqual(JSON.parse(rows.out), ['through']);
  });
});
