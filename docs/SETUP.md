# Setup — machines, toolchain, deployment

Read only for toolchain or deployment problems.

## Machines

- Mac (`~/dev/Boxing-Clever-gh`) — primary development.
- Windows / WSL2 — secondary; same commands.
- Atrium server (Arch Linux; the DigitalOcean droplet for the public
  domain) — where the chamber is mounted. Atrium is `~/Atrium`, and each
  chamber's repo sits in the home folder beside it, so this one is cloned to
  `~/Boxing-Clever`, the repo's own name (`dev/` is the Mac's). v1 was only
  ever on the Mac, so nothing on the server has that name. Backed up; the
  SQLite file lives in its backup set.
- Claude Code's cloud workspace — runs `deno test` and `deno check`; cannot
  open a browser or reach Atrium.

## Toolchain

| Tool | Version | Notes |
|---|---|---|
| Deno | **current stable, kept upgraded** — never pinned. Floor: 2.9 (2026-10-31: 2.9.7 on the Mac, 2.9.6 in the cloud) | `node:sqlite` needs ≥ 2.2. When an upgrade breaks something, raise the floor here and say what broke. The Unities hooks need `--allow-run=git,deno --allow-read --allow-env` — see tasks/00 Notes and the 2026-12-02 decision there |
| Atrium | `~/dev/Atrium` on the Mac, `~/Atrium` on the server | for mounted runs only; standalone runs do not need it |

No pnpm, no npm, and no Node for the app itself; Node is used only to run the
gate's own tests (`node --test`, runbook Appendix J). Dependencies are declared in
`deno.json` `imports`; Atrium's `import_map.json` must carry the same
entries at deploy (D1). `deno.lock` is not tracked, as in Atrium: the
import map there is the one resolution that matters.

## Tasks (`deno.json`)

```
deno task dev      # deno serve --watch on http://localhost:8890, data/boxing.db; BOXING_DEV=1 bundles /app.js per request
deno task test     # all tiers, in-memory SQLite; --allow-run=deno for the tests that run a script (the record compiler, the TBRB scripts), sh for tests/deploy.test.ts
deno task check    # type-check mod.ts, front/app.ts, scripts/build.ts and tests/
deno task build    # emit front/dist/app.js, the browser bundle served when BOXING_DEV is unset (D7, D33)
deno task migrate  # apply pending migrations to data/boxing.db (the server also does, on first use: D29)
deno task record   # compile docs/DECISIONS.md and docs/PLAN.md from tasks/; run before every commit
deno lint / deno fmt --check   # built-ins, not tasks; fmt covers code only (Markdown and the runbook's scripts excluded); lint leaves out .claude/, the plugin's files
deno task hooks     # once per clone: git config core.hooksPath .githooks
deno task changelog -- <version>   # the only writer of CHANGELOG.md
deno task check-unit-test          # the gate's own tests (node --test)
```

Environment: `BOXING_DB` (path; default `data/boxing.db` in this repo,
resolved from the module, not the working directory, so it holds under
Atrium; `:memory:` in tests). `BOXING_DEV` (any value): `/app.js` is
bundled from `front/app.ts` on every request, so a reload shows the edit
(`deno serve --watch` restarts only on server changes); unset, `/app.js` is
`front/dist/app.js` or a 500 that says to run `deno task build`. The
standalone port is the `--port` in the `dev` task.

The bundler is `Deno.bundle`, behind `"unstable": ["bundle"]` in
`deno.json`, so it is the one part of the toolchain Deno may still change.
If an upgrade breaks it, pin esbuild instead (D7's fallback) and record it
here and in DECISIONS.

## The database on the server

First, once, clone the repo on the server (its folder must not exist yet):

    ssh <server> git clone git@github.com:erezschatz/Boxing-Clever.git Boxing-Clever

`data/` is gitignored, so a clone has no database, and neither the pull nor
`scripts/deploy.sh` brings one. Before the chamber is first mounted on the
server, copy the database it should start from up to the server's checkout:
the Mac's `data/boxing.db` (the v1 and sheet imports and everything scored since).
Stop the local chamber first (`deno task dev`, the TBRB launchd job), so the copy is
whole; the file is a single file (journal mode `delete`, no `-wal` beside it):

    ssh <server> mkdir Boxing-Clever/data
    scp data/boxing.db <server>:Boxing-Clever/data/boxing.db

Copy only onto a server with no `data/boxing.db` yet: once the chamber runs there,
that file is the one in use and in the server's backup set, and a copy from the Mac
would overwrite what was scored there. The next deploy's `deno task migrate`
brings the copy up to the schema of the code it runs. From then on the Mac's file
is a development copy; score on the server.

## Mounting in Atrium

```
ln -s ~/Boxing-Clever ~/Atrium/core/chambers/boxing
```
On the server the chambers are in Atrium's `core/chambers/`, beside Domo.
`chambers.json`: `"boxing": { "path": "/core/chambers/boxing/" }` →
`https://boxing.<ATRIUM_DOMAIN>/`; Atrium imports `mod.ts` from that path,
relative to its own folder, so a path that does not match the symlink stops
Atrium at startup. The chamber's default database path then runs through the
symlink, which Deno's `node:sqlite` refuses ("unable to open database file"),
so `openDatabase` opens the file by its real path. Add this repo's `imports` (`hono`, `zod`; `lit-html` is
only in the browser bundle) to Atrium's import map. Restart Atrium. Atrium's
`.gitignore` covers what is inside `core/chambers/*/` but not the symlink
itself, so `core/chambers/boxing` shows as untracked in Atrium's `git status`.

## TBRB daily scrape (task 12)

Until deploy the laptop's database is the one in use, so the daily run is a
launchd job there: `scripts/tbrb-daily.plist` runs `scripts/tbrb-daily.ts`
at 12:00, or at the first wake after, into `data/boxing.db`, and appends
one line per run to `~/Library/Logs/boxing-clever-tbrb.log`. Its paths are
absolute (`/opt/homebrew/bin/deno`, `~/dev/boxing-clever-gh`); edit them if
either moves. Install it once:

    cp scripts/tbrb-daily.plist ~/Library/LaunchAgents/local.boxing-clever.tbrb-daily.plist
    launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/local.boxing-clever.tbrb-daily.plist

Run it now, to see it work: `launchctl kickstart gui/$(id -u)/local.boxing-clever.tbrb-daily`.
Remove it (at deploy): `launchctl bootout gui/$(id -u)/local.boxing-clever.tbrb-daily`
and delete the copy in `~/Library/LaunchAgents`. By hand at any time:
`deno task tbrb-daily` (or `-- --date YYYY-MM-DD`, never before the latest
list stored; `-- --url <page>`).

At deploy (task 14) the job moves to a systemd user timer on the Atrium
machine: `scripts/tbrb-daily.timer` starts `scripts/tbrb-daily.service` at
12:00 server time. Being `Persistent`, a run missed while the server was down
starts as the user manager comes up at boot, which may be before the network
is; a run that fails is tried again 5 minutes later, three times at most, and
then waits for the next day's 12:00 (a page the parser refuses fails the same
way, so it too is tried four times). The service runs `deno task tbrb-daily` in
`~/Boxing-Clever`, so the run's permissions are the task's in `deno.json`.
A user timer runs with nobody logged in only if lingering is on for your
user; Atrium being a system service does not turn it on. Check with
`loginctl show-user $USER -p Linger`, and if it says `no`:
`sudo loginctl enable-linger $USER`. The run writes the same
`data/boxing.db` as the chamber, so Atrium's system service must run as you
(`User=` in its unit), or the two would leave files the other cannot write.

The units are linked from the checkout, not copied, so a pull changes the units
in use and `scripts/deploy.sh`'s `daemon-reload` picks the change up. Their
`ExecStart` names `/usr/bin/deno`; if `which deno` on the server says otherwise,
override it in a drop-in, which a pull does not touch, never in the repo's file:
`systemctl --user edit tbrb-daily.service`, and in it

    [Service]
    ExecStart=
    ExecStart=/path/to/deno task tbrb-daily

Install it on the server once the database has been copied up ("The database
on the server"), and in the same sitting take the laptop's job down (above), so
only one machine stores lists:

    systemctl --user link ~/Boxing-Clever/scripts/tbrb-daily.service ~/Boxing-Clever/scripts/tbrb-daily.timer
    systemctl --user enable --now tbrb-daily.timer

`systemctl --user list-timers tbrb-daily.timer` shows the next run;
`systemctl --user start tbrb-daily.service` runs it now (after four failed
starts within the hour, `systemctl --user reset-failed tbrb-daily.service`
first); its output is in `journalctl --user -u tbrb-daily`.

## Deployment

On the Atrium server, in this repo's checkout there:

    scripts/deploy.sh

It runs, in order: `git pull --ff-only`, `deno task migrate`, `deno task build`
(writes `front/dist/app.js`; Atrium's process serves it without `BOXING_DEV`),
`systemctl --user daemon-reload` (the TBRB timer's units are user units linked
from the checkout, "TBRB daily scrape"), and `sudo systemctl restart atrium`
(on the server Atrium is a system service, `atrium.service`). Run it as
yourself, not with `sudo`: it refuses to run as root, and asks for your
password (`sudo -v`) before it pulls, so a refused password changes nothing;
only the restart then uses it. Run whole as root, the pull, the migration and the build would
leave files your user cannot write, and the reload would miss your user's
units. Five seconds after the restart it asks systemd whether Atrium is still
running, since Atrium imports the chamber as it starts and an import it cannot
resolve ends it; if not, the deploy fails and says to read
`journalctl -u atrium`. It ends with `== deployed` only when every step held.
It can be run from any directory. A pull that changes `scripts/deploy.sh`
itself hands over to the new script, once (`== the pull changed the deploy:
running the new one`), so the steps run are the pulled ones. That works only
once the running copy has the hand-over: the deploy that first pulls it runs
the old copy's steps, which are the same.

An error the chamber did not expect answers the browser with a 500 that says
only "internal error"; the error itself goes to Atrium's journal:
`journalctl -u atrium`.

It stops at the first step that fails, with that step's error, and then Atrium is
not restarted. That does not take back the steps before it, because the chamber
reads `front/` and `front/dist/app.js` from disk on every request: after a
failed migration the old code serves the pulled pages, after a failed build the
old code runs against the migrated database, and after a failed restart the new
bundle talks to the old API. Fix the step and run the deploy again. A pull that
cannot fast-forward (the server's checkout has a commit of its own) changes
nothing; sort the checkout out by hand and run it again.
