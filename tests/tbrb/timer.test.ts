// The daily TBRB run's systemd units for the Atrium server (task 12;
// SETUP.md, "TBRB daily scrape"): the timer starts the service once a day at
// 12:00 and catches up a run missed while the server was down; the service
// runs this repo's own `tbrb-daily` task in the server's checkout, and tries a
// failed run again a bounded number of times.
// systemd is not on the Mac, so the units are read as the files they are.
import { deepStrictEqual, strictEqual as assertEquals } from 'node:assert/strict';

type Unit = Record<string, Record<string, string[]>>;

// An INI unit file as section → key → values, comments and blank lines left out.
async function unit(name: string): Promise<Unit> {
  const text = await Deno.readTextFile(new URL(`../../scripts/${name}`, import.meta.url));
  const out: Unit = {};
  let section = '';
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (line === '' || line.startsWith('#') || line.startsWith(';')) continue;
    const head = line.match(/^\[(.+)\]$/);
    if (head) {
      section = head[1];
      out[section] ??= {};
      continue;
    }
    const eq = line.indexOf('=');
    const key = line.slice(0, eq).trim();
    (out[section][key] ??= []).push(line.slice(eq + 1).trim());
  }
  return out;
}

Deno.test('the timer starts the run every day at 12:00 and catches up one missed while down', async () => {
  const timer = await unit('tbrb-daily.timer');
  deepStrictEqual(timer.Timer.OnCalendar, ['*-*-* 12:00:00']);
  deepStrictEqual(timer.Timer.Persistent, ['true']);
  // Enabling it hooks it to the user manager's timers, so it survives a reboot.
  deepStrictEqual(timer.Install.WantedBy, ['timers.target']);
  // With no Unit= it starts the service of its own name.
  assertEquals(timer.Timer.Unit, undefined);
});

Deno.test("the service runs the repo's tbrb-daily task in the server's checkout, retrying a failure three times", async () => {
  const service = await unit('tbrb-daily.service');
  deepStrictEqual(service.Service.Type, ['oneshot']);
  deepStrictEqual(service.Service.WorkingDirectory, ['%h/dev/Boxing-Clever-gh']);
  const [exec] = service.Service.ExecStart;
  const [deno, ...args] = exec.split(/\s+/);
  assertEquals(deno.startsWith('/'), true, 'systemd needs the absolute path to deno');
  deepStrictEqual(args, ['task', 'tbrb-daily']);
  // A failed run, such as the catch-up at boot before the network is up, is
  // tried again 5 minutes later, and at most three times: four starts within
  // the hour is the limit, after which it waits for the next day's timer.
  deepStrictEqual(service.Service.Restart, ['on-failure']);
  deepStrictEqual(service.Service.RestartSec, ['5min']);
  deepStrictEqual(service.Unit.StartLimitBurst, ['4']);
  deepStrictEqual(service.Unit.StartLimitIntervalSec, ['1h']);
  // The task it names is the one deno.json defines, so the run's permissions
  // are the task's and nowhere else.
  const config = JSON.parse(
    await Deno.readTextFile(new URL('../../deno.json', import.meta.url)),
  );
  assertEquals(typeof config.tasks['tbrb-daily'], 'string');
  // Not started by anything but its timer: no [Install] to enable it on its own.
  assertEquals(service.Install, undefined);
});
