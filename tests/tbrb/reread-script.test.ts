// The TBRB back-fill as a script (task 13, D189): what it says, its exit
// code, and what a run and a dry run leave in a database file. The test may
// not write, so the files are made and read by `deno eval` in
// tests/helpers/reread-db.ts. What the re-read itself reads is
// tests/api/tbrb.test.ts.
import { deepStrictEqual, match, strictEqual as assertEquals } from 'node:assert/strict';

const script = new URL('../../scripts/tbrb-reread.ts', import.meta.url).pathname;
const helper = new URL('../helpers/reread-db.ts', import.meta.url).href;
const config = new URL('../../deno.json', import.meta.url).pathname;
const text = (b: Uint8Array) => new TextDecoder().decode(b);

async function run(
  db: string,
  args: string[],
): Promise<{ code: number; out: string; err: string }> {
  const out = await new Deno.Command('deno', {
    args: ['run', '--allow-read', '--allow-write', '--allow-env', script, ...args],
    env: { BOXING_DB: db },
    stdout: 'piped',
    stderr: 'piped',
  }).output();
  return { code: out.code, out: text(out.stdout), err: text(out.stderr) };
}

// Runs `code` with the helper imported as `h`, and answers what it prints, as JSON.
async function evaluate(code: string): Promise<unknown> {
  const out = await new Deno.Command('deno', {
    args: ['eval', '--config', config, `import * as h from '${helper}'; ${code}`],
    stdout: 'piped',
    stderr: 'piped',
  }).output();
  if (out.code !== 0) throw new Error(text(out.stderr));
  return JSON.parse(text(out.stdout));
}

async function scratch(): Promise<{ dir: string; done: () => Promise<unknown> }> {
  const dir = (await evaluate('console.log(JSON.stringify(Deno.makeTempDirSync()))')) as string;
  return {
    dir,
    done: () =>
      evaluate(`Deno.removeSync(${JSON.stringify(dir)}, { recursive: true }); console.log(1)`),
  };
}

Deno.test('a dry run counts a rank left behind and leaves it; the run stores it', async () => {
  const { dir, done } = await scratch();
  try {
    const db = `${dir}/boxing.db`;
    const bout = await evaluate(`console.log(await h.leftBehind(${JSON.stringify(db)}))`);
    const rank = () =>
      evaluate(`console.log(JSON.stringify(h.rankOf(${JSON.stringify(db)}, ${bout})))`);
    assertEquals(await rank(), null);

    const dry = await run(db, ['--', '--dry-run']);
    assertEquals(dry.code, 0, dry.err);
    match(dry.out, /^tbrb-reread: 1 bout rank would change; nothing changed$/m);
    assertEquals(await rank(), null);

    const real = await run(db, []);
    assertEquals(real.code, 0, real.err);
    match(real.out, /^tbrb-reread: 1 bout rank changed$/m);
    assertEquals(await rank(), 0);

    // A database that already agrees: 0, either way.
    match((await run(db, [])).out, /^tbrb-reread: 0 bout ranks changed$/m);
    match((await run(db, ['--dry-run'])).out, /0 bout ranks would change/);
  } finally {
    await done();
  }
});

Deno.test('a dry run refuses a database a migration behind, and migrates nothing', async () => {
  const { dir, done } = await scratch();
  try {
    const db = `${dir}/old.db`;
    await evaluate(`h.oneBehind(${JSON.stringify(db)}); console.log(1)`);
    const before = await evaluate(`console.log(JSON.stringify(h.versions(${JSON.stringify(db)})))`);
    const dry = await run(db, ['--dry-run']);
    assertEquals(dry.code, 1);
    match(
      dry.err,
      /no bout rank changed: the database has not had migration \d+; run without --dry-run/,
    );
    deepStrictEqual(
      await evaluate(`console.log(JSON.stringify(h.versions(${JSON.stringify(db)})))`),
      before,
    );
    // The run migrates it, as the chamber would, then re-reads.
    const real = await run(db, []);
    assertEquals(real.code, 0, real.err);
    assertEquals(
      (await evaluate(`console.log(JSON.stringify(h.versions(${JSON.stringify(db)})))`) as number[])
        .length,
      (before as number[]).length + 1,
    );
  } finally {
    await done();
  }
});

Deno.test('a path with no database at it is refused, and no file is made', async () => {
  const { dir, done } = await scratch();
  try {
    const db = `${dir}/typo.db`;
    for (const args of [['--dry-run'], []]) {
      const r = await run(db, args);
      assertEquals(r.code, 1);
      match(r.err, /tbrb-reread failed, no bout rank changed: no database at .*typo\.db/);
    }
    assertEquals(
      await evaluate(
        `console.log(JSON.stringify((() => { try { Deno.statSync(${
          JSON.stringify(db)
        }); return true } catch { return false } })()))`,
      ),
      false,
    );
  } finally {
    await done();
  }
});

Deno.test('a fresh in-memory database: the run migrates it, the dry run will not', async () => {
  const r = await run(':memory:', ['--']);
  assertEquals(r.code, 0, r.err);
  match(r.out, /^tbrb-reread: 0 bout ranks changed$/m);
  const dry = await run(':memory:', ['--dry-run']);
  assertEquals(dry.code, 1);
  match(dry.err, /has not had migration 1, /);
});

Deno.test('an argument the script does not know exits 1, changing nothing', async () => {
  const bad = await run(':memory:', ['--everything']);
  assertEquals(bad.code, 1);
  match(bad.err, /tbrb-reread failed, no bout rank changed/);
});
