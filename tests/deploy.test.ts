// The deploy script (scripts/deploy.sh, task 14): on the Atrium server it
// pulls, migrates, builds, reloads systemd's units (the TBRB timer's are
// linked from the checkout) and restarts Atrium, in that order, stops at the
// first step that fails, so Atrium is never restarted after a failure, and
// says it deployed only if Atrium is still running after the restart.
// The test may not write, so tests/helpers/deploy-sandbox.sh makes a
// throwaway server checkout, with `deno` and `systemctl` replaced by
// stand-ins that log their calls, and runs the script in it.
import { deepStrictEqual, strictEqual as assertEquals } from 'node:assert/strict';

const sandbox = new URL('./helpers/deploy-sandbox.sh', import.meta.url).pathname;

type Outcome = 'none' | 'diverged' | 'migrate' | 'build' | 'restart' | 'down';

async function deploy(
  fail: Outcome,
): Promise<{ ok: boolean; said: string[]; calls: string[]; atOrigin: boolean }> {
  const out = await new Deno.Command('sh', {
    args: [sandbox, fail],
    stdout: 'piped',
    stderr: 'piped',
  })
    .output();
  const text = new TextDecoder().decode(out.stdout);
  assertEquals(out.code, 0, new TextDecoder().decode(out.stderr));
  const lines = text.trim().split('\n');
  return {
    ok: lines[0] === 'exit: 0',
    said: lines.filter((l) => l.startsWith('said: ')).map((l) => l.slice(6)),
    calls: lines.filter((l) => l.startsWith('call: ')).map((l) => l.slice(6)),
    atOrigin: lines.includes('server: at origin'),
  };
}

const migrate = 'deno task migrate (in SERVER)';
const build = 'deno task build (in SERVER)';
const reload = 'systemctl --user daemon-reload';
const restart = 'systemctl --user restart atrium';
const running = 'systemctl --user is-active --quiet atrium';

Deno.test('a deploy pulls origin, then migrates, builds and restarts Atrium, in its own checkout', async () => {
  const run = await deploy('none');
  assertEquals(run.ok, true);
  assertEquals(run.atOrigin, true);
  deepStrictEqual(run.calls, [migrate, build, reload, restart, running]);
  deepStrictEqual(run.said, ['deployed']);
});

Deno.test('a server that cannot fast-forward to origin is left alone: nothing migrated, built or restarted', async () => {
  const run = await deploy('diverged');
  assertEquals(run.ok, false);
  assertEquals(run.atOrigin, false);
  deepStrictEqual(run.calls, []);
});

Deno.test('a migration that fails stops the deploy before the build and the restart', async () => {
  const run = await deploy('migrate');
  assertEquals(run.ok, false);
  deepStrictEqual(run.calls, [migrate]);
});

Deno.test('a build that fails stops the deploy before the restart', async () => {
  const run = await deploy('build');
  assertEquals(run.ok, false);
  deepStrictEqual(run.calls, [migrate, build]);
});

Deno.test('a restart that fails makes the deploy fail', async () => {
  const run = await deploy('restart');
  assertEquals(run.ok, false);
  deepStrictEqual(run.calls, [migrate, build, reload, restart]);
  deepStrictEqual(run.said, []);
});

Deno.test('Atrium not running after the restart fails the deploy, and it says so', async () => {
  const run = await deploy('down');
  assertEquals(run.ok, false);
  deepStrictEqual(run.calls, [migrate, build, reload, restart, running]);
  deepStrictEqual(run.said, ['not running']);
});
