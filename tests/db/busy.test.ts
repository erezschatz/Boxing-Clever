// Two processes writing the one file (server/db/connection.ts): the chamber,
// and the daily TBRB run beside it on the server. A write that finds the other
// mid-write waits for it, up to BUSY_TIMEOUT_MS, and then goes through, even in
// a transaction that reads before it writes; one that would wait longer than
// that fails, rather than hang. Each side is its own process
// (tests/helpers/busy-db.ts), since the test itself may not write.
import { deepStrictEqual, match, strictEqual as assertEquals } from 'node:assert/strict';
import { join } from 'node:path';
import { BUSY_TIMEOUT_MS } from '../../server/db/connection.ts';

const helper = new URL('../helpers/busy-db.ts', import.meta.url).pathname;
const text = (b: Uint8Array) => new TextDecoder().decode(b);

function side(args: string[]): Deno.ChildProcess {
  return new Deno.Command('deno', {
    args: ['run', '--allow-read', '--allow-write', '--allow-env', helper, ...args],
    stdout: 'piped',
    stderr: 'piped',
  }).spawn();
}

async function once(args: string[]): Promise<string> {
  const out = await side(args).output();
  assertEquals(out.code, 0, text(out.stderr));
  return text(out.stdout).trim();
}

// Starts the holder and resolves once it holds the lock.
async function holding(path: string, ms: number): Promise<Deno.ChildProcess> {
  const holder = side(['hold', path, String(ms)]);
  const reader = holder.stdout.getReader();
  const { value } = await reader.read();
  assertEquals(text(value!).trim(), 'holding');
  reader.releaseLock();
  return holder;
}

async function withFile(test: (path: string) => Promise<void>) {
  const dir = JSON.parse(await once(['make'])) as string;
  try {
    await test(join(dir, 'db.sqlite'));
  } finally {
    await once(['remove', dir]);
  }
}

Deno.test('a write that finds another process mid-write waits for it, then goes through', async () => {
  await withFile(async (path) => {
    const holder = await holding(path, 1000);
    const writer = await side(['write', path]).output();
    const held = await holder.output();
    assertEquals(held.code, 0);
    assertEquals(writer.code, 0, text(writer.stdout) + text(writer.stderr));
    const [ok, asked, got] = text(writer.stdout).trim().split(' ');
    assertEquals(ok, 'ok');
    const released = Number(text(held.stdout).trim().replace(/^released /, ''));
    // It asked for the lock while the other held it, so it met the lock and
    // did not merely find the file free, and it got the lock only once the
    // other was letting go (`released` is taken just before its commit).
    assertEquals(Number(asked) < released, true, `asked ${asked}, released ${released}`);
    assertEquals(Number(got) >= released, true, `got ${got}, released ${released}`);
    deepStrictEqual(JSON.parse(await once(['rows', path])), ['held', 'waited']);
  });
});

Deno.test('a write still locked out after the busy timeout fails, and writes nothing', async () => {
  await withFile(async (path) => {
    const holder = await holding(path, BUSY_TIMEOUT_MS + 2000);
    const writer = await side(['write', path]).output();
    assertEquals(writer.code, 1);
    match(text(writer.stdout), /locked/);
    assertEquals((await holder.output()).code, 0);
    deepStrictEqual(JSON.parse(await once(['rows', path])), ['held']);
  });
});
