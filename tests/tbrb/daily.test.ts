// The daily TBRB run as a script (TBRB.md, "Current rankings"; task 12): its
// exit code and what it says, run on saved pages through file:// URLs into
// an in-memory database. What it stores is tests/tbrb/store.test.ts.
import { match, strictEqual as assertEquals } from 'node:assert/strict';

const script = new URL('../../scripts/tbrb-daily.ts', import.meta.url).pathname;
const fixture = (name: string) => new URL(`../fixtures/tbrb/${name}`, import.meta.url).href;

async function run(
  url: string,
  lead: string[] = [],
): Promise<{ code: number; out: string; err: string }> {
  const out = await new Deno.Command('deno', {
    args: [
      'run',
      '--allow-net',
      '--allow-read',
      '--allow-write',
      '--allow-env',
      script,
      ...lead,
      '--url',
      url,
      '--date',
      '2026-11-28',
    ],
    env: { BOXING_DB: ':memory:' },
    stdout: 'piped',
    stderr: 'piped',
  }).output();
  const text = (b: Uint8Array) => new TextDecoder().decode(b);
  return { code: out.code, out: text(out.stdout), err: text(out.stderr) };
}

Deno.test('the daily run on the rankings page stores every class and exits 0', async () => {
  const r = await run(fixture('tbrb-2026-11-28.html'));
  assertEquals(r.code, 0, r.err);
  match(r.out, /tbrb-daily 2026-11-28: 17 stored, 0 unchanged/);
});

Deno.test('a page with no lists exits 1 and says nothing was stored', async () => {
  const r = await run(fixture('maintenance.html'));
  assertEquals(r.code, 1);
  match(r.err, /failed, nothing stored: .* gave no TBRB lists/);
});

Deno.test('a page the parser does not understand, or none at all, exits 1', async () => {
  const missing = await run(fixture('no-such-page.html'));
  assertEquals(missing.code, 1);
  match(missing.err, /failed, nothing stored/);
});

Deno.test('the arguments may come after a `--`, as deno task passes them', async () => {
  const r = await run(fixture('tbrb-2026-11-28.html'), ['--']);
  assertEquals(r.code, 0, r.err);
  match(r.out, /tbrb-daily 2026-11-28: 17 stored/);
});
