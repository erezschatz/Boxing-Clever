// The deploy script (scripts/deploy.sh, task 14): on the Atrium server it
// pulls, migrates, builds, reloads systemd's units (the TBRB timer's are
// linked from the checkout, user units) and restarts Atrium, a system service,
// with sudo, in that order, stops at the
// first step that fails, so Atrium is never restarted after a failure, and
// says it deployed only if Atrium is still running after the restart. It is
// run as the user, never as root, and sudo asks for the password before
// anything changes. A pull that changes the deploy script itself runs the
// new script, once, for the rest.
// The test may not write, so tests/helpers/deploy-sandbox.sh makes a
// throwaway server checkout, with `deno`, `systemctl` and `sudo` replaced by
// stand-ins that log their calls, and runs the script in it.
import { deepStrictEqual, strictEqual as assertEquals } from 'node:assert/strict';

const sandbox = new URL('./helpers/deploy-sandbox.sh', import.meta.url).pathname;

type Outcome =
  | 'none'
  | 'diverged'
  | 'migrate'
  | 'build'
  | 'restart'
  | 'down'
  | 'root'
  | 'sudo'
  | 'changed';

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

const ask = 'sudo -v';
const migrate = 'deno task migrate (in SERVER)';
const build = 'deno task build (in SERVER)';
const reload = 'systemctl --user daemon-reload';
// The stand-in for sudo logs its line, then runs it, so the restart shows twice.
const restart = ['sudo systemctl restart atrium', 'systemctl restart atrium'];
const running = 'systemctl is-active --quiet atrium';

Deno.test('a deploy pulls origin, then migrates, builds and restarts Atrium, in its own checkout', async () => {
  const run = await deploy('none');
  assertEquals(run.ok, true);
  assertEquals(run.atOrigin, true);
  deepStrictEqual(run.calls, [ask, migrate, build, reload, ...restart, running]);
  deepStrictEqual(run.said, ['deployed']);
});

Deno.test('a server that cannot fast-forward to origin is left alone: nothing migrated, built or restarted', async () => {
  const run = await deploy('diverged');
  assertEquals(run.ok, false);
  assertEquals(run.atOrigin, false);
  deepStrictEqual(run.calls, [ask]);
});

Deno.test('a migration that fails stops the deploy before the build and the restart', async () => {
  const run = await deploy('migrate');
  assertEquals(run.ok, false);
  deepStrictEqual(run.calls, [ask, migrate]);
});

Deno.test('a build that fails stops the deploy before the restart', async () => {
  const run = await deploy('build');
  assertEquals(run.ok, false);
  deepStrictEqual(run.calls, [ask, migrate, build]);
});

Deno.test('a restart that fails makes the deploy fail', async () => {
  const run = await deploy('restart');
  assertEquals(run.ok, false);
  deepStrictEqual(run.calls, [ask, migrate, build, reload, ...restart]);
  deepStrictEqual(run.said, []);
});

Deno.test('Atrium not running after the restart fails the deploy, and it says so', async () => {
  const run = await deploy('down');
  assertEquals(run.ok, false);
  deepStrictEqual(run.calls, [ask, migrate, build, reload, ...restart, running]);
  deepStrictEqual(run.said, ['not running']);
});

Deno.test('run as root, the deploy refuses before it pulls or asks for anything', async () => {
  const run = await deploy('root');
  assertEquals(run.ok, false);
  assertEquals(run.atOrigin, false);
  deepStrictEqual(run.calls, []);
  deepStrictEqual(run.said, ['not as root']);
});

Deno.test('sudo refusing the password stops the deploy before anything changes', async () => {
  const run = await deploy('sudo');
  assertEquals(run.ok, false);
  assertEquals(run.atOrigin, false);
  deepStrictEqual(run.calls, [ask]);
  deepStrictEqual(run.said, []);
});

Deno.test('a pull that changes the deploy runs the new script, once, and the old one stops', async () => {
  const run = await deploy('changed');
  assertEquals(run.ok, true);
  assertEquals(run.atOrigin, true);
  // The old asks, pulls and hands over; the new asks again (sudo remembers),
  // does not pull, and does every step once.
  deepStrictEqual(run.calls, [ask, ask, migrate, build, reload, ...restart, running]);
  deepStrictEqual(run.said, ['deployed', 'rerun', 'no second pull', 'new script']);
});

Deno.test('a pull that leaves the deploy as it was does not run it again', async () => {
  const run = await deploy('none');
  deepStrictEqual(run.said, ['deployed']);
  deepStrictEqual(run.calls.filter((c) => c === ask), [ask]);
});
