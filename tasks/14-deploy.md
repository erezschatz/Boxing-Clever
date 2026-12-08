# 14 · Deploy

## Context

**Promise.** The new app is the one I use, at its Atrium address, with all the data in
it.

*Edited 2026-11-07 under D40:* what happens to v1 (kept running, unused,
deleted with its data kept, or anything else) is not part of this task or
of this rewrite's completion. The promise's clause on v1 and the box that
stopped its processes are removed.

**Acceptance.**
- [x] Mounted in Atrium: symlinked into `chambers/boxing`, registered in `chambers.json`, `hono` and `zod` in Atrium's import map, reachable behind the login, Atrium's session script injecting cleanly (moved from tasks 01 and 06, D16) *(2026-12-08, checked by Erez in the browser: the pages load, behind the login (a private window is sent to Atrium's login page); Atrium's session script is in the page with a session cookie in force; the console's only errors are for a `static.cloudflareinsights.com` beacon that is in neither this repo, Atrium nor the chamber's HTML)*
- [x] `scripts/deploy.sh` (pull, migrate, build, restart) per SETUP.md; run on the Atrium server *(2026-12-08: run by Erez on the server at 6889d23; his word: "deployed, pages load now")*
- [x] Final data imported: the latest v1 dumps (task 10 re-run), rejects zero or accepted *(2026-12-07: the 22 Nov dumps are the latest, since v1's MongoDB holds the same 172 documents, none edited since, as Claude checked, and its MySQL the same 173 bouts (highest id 175), 37 events and 323 fighters, as Erez checked; batch 1 in `data/boxing.db` is their import, and Erez accepted its 19 rejects on 2026-11-23, task 10)*
- [x] `CHANGELOG.md` compiled; version 2.0.0 *(2026-12-08: `deno task changelog -- 2.0.0`, 101 records from 62 task files since the first commit; `version` 2.0.0 in `deno.json`, the health endpoint and SPEC, in the release commit)*
- [x] Verified by Erez: a fight scored on the deployed chamber *(2026-12-08, his word: "fight scored and finalised")*

## Decisions

### 2026-12-07 · The deploy restarts Atrium's user service

**Decision** — `scripts/deploy.sh` ends with `systemctl --user restart atrium`, the user service Atrium's own `CLAUDE.md` says it runs as.
**Rejected** — Leaving the restart to be done by hand; `sudo systemctl restart atrium`, the system-service form in Atrium's README, which is not how this server runs it.
**Why** — SETUP.md's four steps include the restart, and the chamber runs inside Atrium's process, so only restarting Atrium loads the new code.

### 2026-12-07 · The deploy only fast-forwards, and stops at the first failure

**Decision** — `git pull --ff-only`, under `set -eu`: a pull, migration, build or restart that fails ends the deploy there, with a non-zero exit, and nothing after it runs.
**Rejected** — `git fetch` with `git reset --hard origin/main`, which would throw away anything done in the server's checkout by hand; carrying on past a failed step.
**Why** — A restart after a failed build or migration would bring Atrium up on a broken chamber; a server checkout that has drifted is something to look at, not overwrite.

### 2026-12-07 · The deploy script is tested with stand-ins for deno and systemctl

**Decision** — `tests/deploy.test.ts` runs the real script through `tests/helpers/deploy-sandbox.sh`, which makes a throwaway origin and server clone with real git and puts logging stand-ins for `deno` and `systemctl` first on PATH. The test task's `--allow-run` gains `sh`.
**Rejected** — An environment variable that replaces the restart command, a setting only the test would use; leaving a shell script untested.
**Why** — The test may not write, so the sandbox is made by a shell script it runs, as the TBRB script tests do with `deno eval`; stand-ins on PATH leave the script exactly as it runs on the server.

### 2026-12-07 · The deploy checks Atrium is still running after the restart

**Decision** — Five seconds after `systemctl --user restart atrium`, the deploy runs `systemctl --user is-active --quiet atrium` and fails, saying so, if Atrium is not running. The test's stand-in for `sleep` returns at once.
**Rejected** — Taking `restart`'s success as the deploy's (the first version, found by the design reader); an HTTP request to the chamber, which sits behind Atrium's login at an address the script would have to be told; a retry loop or a rollback, which the review did not ask for.
**Why** — `restart` returns once Atrium has started, and Atrium imports the chamber as it starts, so a pulled import it cannot resolve ends it a moment later; asking systemd after a pause catches that with nothing to configure.

### 2026-12-08 · The server's checkout is `~/dev/Boxing-Clever`

**Decision** — On the Atrium server the repo is cloned to `~/dev/Boxing-Clever`, the repo's own name; `scripts/tbrb-daily.service` runs in `%h/dev/Boxing-Clever`, and SETUP's server commands (the database copy, the Atrium symlink, linking the units) name that folder. The Mac's clone stays `~/dev/Boxing-Clever-gh` (D15). This supersedes the folder in task 12's 2026-12-07 decision on the server's units (`%h/dev/Boxing-Clever-gh`); the rest of that decision stands.
**Rejected** — `~/dev/Boxing-Clever-gh` on the server too (task 12's), as Erez did not want it: the `-gh` exists only so the Mac's clone does not clash with v1's `~/dev/Boxing-Clever`; a unit that finds its checkout without naming it, which systemd has no specifier for.
**Why** — Erez's word on 2026-12-08: the repo is called Boxing-Clever, and the suffix is a local workaround, not the project's name.

### 2026-12-08 · CLAUDE.md's rule on v1 is about the Mac's clone, and stays as written

**Decision** — CLAUDE.md's "Never write to `~/dev/Boxing-Clever` (v1)" is left as it is: it names v1's clone on the Mac, where `docs/BOXING-CLEVER-V1.md` puts it. SETUP's line on the server says its `~/dev/Boxing-Clever` is v2, this repo, and that v1's clone is the Mac's. Before the first clone, SETUP has the server checked for an existing `~/dev/Boxing-Clever`, which is not used until its remote is this repo's.
**Rejected** — Rewording CLAUDE.md in this commit (the design reader's suggested fix), which is Erez's file of standing rules and not something a folder name needs; assuming the droplet has no v1 tree, which nothing in this repo shows.
**Why** — The design reader found that the server's checkout now has v1's name, so the rule could read as a ban on the deployed checkout, and that a v1 tree already in that folder would be mounted, and have the database copied into it, by SETUP's commands.

### 2026-12-08 · The server's checkout is `~/Boxing-Clever`, beside `~/Atrium`

**Decision** — On the Atrium server the repo is cloned to `~/Boxing-Clever` and Atrium is `~/Atrium`: every chamber's repo sits in the home folder there, and `dev/` is the Mac's. `scripts/tbrb-daily.service` runs in `%h/Boxing-Clever`; SETUP's server commands, its list of machines and its toolchain table, and `scripts/deploy.sh`'s comment on Atrium, name those folders. This supersedes the folder in the decision above, "The server's checkout is `~/dev/Boxing-Clever`".
**Rejected** — `~/dev/Boxing-Clever` (that decision's), which carried the Mac's layout to the server; `~/dev/Atrium` on the server, where SETUP's symlink pointed and which was the Mac's path assumed.
**Why** — Erez's word on 2026-12-08: Atrium's chambers are in the home folder on the server, and Atrium is `~/Atrium`.
Supersedes: D226

### 2026-12-08 · The server's check for a v1 tree is dropped; CLAUDE.md's v1 rule no longer meets the server

**Decision** — SETUP no longer has the server checked for an existing `~/dev/Boxing-Clever`, and says v1 was only ever on the Mac. With the server's checkout at `~/Boxing-Clever`, CLAUDE.md's "Never write to `~/dev/Boxing-Clever` (v1)" names no folder on the server. This supersedes the check in the decision above on CLAUDE.md's rule; leaving CLAUDE.md as written stands.
**Rejected** — Keeping the check, which guarded against a v1 tree Erez says was never on the server.
**Why** — Erez's word on 2026-12-08: v1 was never deployed anywhere but the Mac.
Supersedes: D227

### 2026-12-08 · SETUP makes `data/` on the server before copying the database

**Decision** — SETUP clones the repo on the server first (it never said to), then its copy of the database runs `ssh <server> mkdir Boxing-Clever/data` before the `scp`: no `-p`, so without a clone it fails rather than making the folder the clone needs empty (the design reader's finding on the first version, review below).
**Rejected** — Leaving it, as a finding already in `HEAD` (the design reader's third, this morning); running `deno task migrate` first to make the folder, which also makes an empty `boxing.db` that SETUP then forbids copying over.
**Why** — `data/` is gitignored, so a fresh clone has none and the `scp` as written fails; the lines are rewritten here anyway, and the step was in the list Erez is following.

### 2026-12-08 · On the server the chamber is linked into Atrium's `core/chambers/`

**Decision** — The symlink is `~/Atrium/core/chambers/boxing` and the `chambers.json` entry `"path": "/core/chambers/boxing/"`, as the server's other chambers are. The first acceptance box's "symlinked into `chambers/boxing`" is read as that folder on the server; the Context is not edited. SETUP and SPEC say so; no code changes, as nothing in this repo depends on where Atrium links it in.
**Rejected** — The top-level `chambers/` that Atrium's README and CLAUDE.md describe, and SETUP said, which is not how the server is laid out.
**Why** — Erez's word on 2026-12-08: on the server the chambers are in `~/Atrium/core/chambers/`; Atrium imports `'.' + path + 'mod.ts'` relative to `atrium.ts`, so the entry must name that folder or Atrium does not start.

### 2026-12-08 · On the server Atrium is a system service: the deploy restarts it with sudo

**Decision** — `scripts/deploy.sh` restarts Atrium with `sudo systemctl restart atrium` and checks it with `systemctl is-active --quiet atrium` (no `--user`; reading a system unit's state needs no root), and points at `journalctl -u atrium`. The rest of the script runs as Erez; `systemctl --user daemon-reload` stays, as the TBRB units are user units. SETUP says to run the deploy as yourself, that lingering must be checked for the timer, and that Atrium's unit must run as Erez since both write `data/boxing.db`. The test's sandbox gains a `sudo` stand-in that logs its line and runs it.
**Rejected** — The user service (the 2026-12-07 decision, from Atrium's `CLAUDE.md`), which on the server fails with "Unit atrium.service not found"; running the whole deploy with `sudo` (Erez asked), which would pull with root's key, leave root-owned files in `.git`, `data/` and `front/dist/` that the TBRB run, as Erez, cannot write, and reload root's user manager instead of Erez's; a sudoers rule for the restart, which is the server's, not this repo's.
**Why** — Erez's first deploy on 2026-12-08 stopped at the restart: Atrium runs on the server as a system service. From D210 the check five seconds after the restart stands, as does the deploy failing and saying so when Atrium is down and the `sleep` stand-in; only its two commands change. D209's stand-ins and D214's user-unit reload stand.
Supersedes: D207
Supersedes: D210

### 2026-12-08 · The deploy refuses root and asks for the password before it pulls

**Decision** — `scripts/deploy.sh` exits at once, saying so, when run as root (`id -u` is 0), and runs `sudo -v` before the pull, so the password is asked, and a refusal stops the deploy, before anything on the server changes. The sandbox gains an `id` stand-in and two cases: run as root, and sudo refusing.
**Rejected** — Asking only at the restart (the first version, found by the design reader), which left a refused password, or a run with no terminal, after the pull, migration and build: half deployed; the rule against running it with sudo written only in SETUP; a sudoers rule with `sudo -n`, which is the server's to set up, not this repo's.
**Why** — The design reader found both: a deploy that fails at the password after changing the server, and nothing stopping `sudo scripts/deploy.sh`, which would leave root-owned files the TBRB run cannot write.

### 2026-12-08 · Atrium's `User=` and lingering stay checks in SETUP

**Decision** — Whether Atrium's system unit runs as Erez, and whether lingering is on for the TBRB timer, are things SETUP says to check on the server (`systemctl show -p User atrium`, `loginctl show-user $USER -p Linger`); the deploy does not check them.
**Rejected** — The deploy refusing to restart when Atrium's `User=` is empty or root (the design reader's suggestion), which would make the script judge the server's Atrium unit, outside this repo.
**Why** — Both are set once on the server; a wrong one shows as "attempt to write a readonly database" or a timer that runs only while logged in, and SETUP says what to look at.

### 2026-12-08 · The database is opened by its folder's real path

**Decision** — `openDatabase` (`server/db/connection.ts`) opens the file by its real path (`Deno.realPathSync`), so a link to the file itself is resolved too; a file not made yet is opened by its folder's real path, the folder having to exist as before. `:memory:` is passed as it is. Every opener goes through it: the chamber, the migration and the scripts.
**Rejected** — `BOXING_DB` set in Atrium's environment to the real path, which puts this chamber's setting in Atrium's unit and in every Atrium process; resolving in `databasePath` only, which would leave a `BOXING_DB` given through a link, and the scripts' own paths, to fail the same way; the symlink the other way round (the checkout inside Atrium), against Atrium's D13.
**Why** — Erez's first mounted run on 2026-12-08 answered every API call with a 500: Deno's `node:sqlite` refuses a path through such a link ("unable to open database file", reproduced on the Mac with Deno 2.9.8 and a linked folder; a link in the system's part of a path, as `/var` on the Mac, is accepted, so not every symlink is refused), and Atrium imports the chamber through `~/Atrium/core/chambers/boxing`, so the default path, relative to the module, runs through the link. The migration in the deploy, run in the checkout itself, opened it fine.

### 2026-12-08 · A pull that changes the deploy runs the new one

**Decision** — `scripts/deploy.sh` notes `HEAD` before its pull; if the pull changed `scripts/deploy.sh`, it says so and `exec`s the new script with `--rerun`, which checks root and asks sudo again (remembered), does not pull, and runs every other step once; with `--rerun` it never hands over again. The sandbox gains a case where origin's new commit changes the script.
**Rejected** — Leaving it (the first deploy after 2026-12-08's change ran the old `--user` restart); a separate updater script run first, which is a second thing to run; `DEPLOY_RERUN=1` in the environment and a second pull (the first version, found by the design reader), which a variable already set in the shell would skip silently, and which a push between the two pulls would leave running a stale copy again; copying the script to a temp file before running it, which runs the old steps all the same.
**Why** — `sh` reads a script as it goes, from the file it opened; `git pull` replaces the file, so the rest of the run is the old copy's. Erez's deploy on 2026-12-08 pulled the sudo restart and then ran the old `systemctl --user restart`.

### 2026-12-08 · An error the chamber did not expect is logged before its 500

**Decision** — `createApp` takes a `log` for errors that are not a schema refusal, `console.error` by default, called before the 500 "internal error"; in Atrium that is the journal. `testApi` passes one that collects them, as `api.logged`, and takes an optional database function so a test can make one fail. Schema refusals (D30) are not logged.
**Rejected** — Logging every error, refusals included, which are the client's and answered; returning the error's message in the 500, which shows the server's paths to the browser; `console.error` called directly, which would print in every test that provokes a 500 and could not be heard by one.
**Why** — On 2026-12-08 every mounted API call was a 500 and nothing anywhere said why; the cause (the database through Atrium's link) was found only by re-running the request by hand with a replaced handler.

## Review · 2026-12-07

By the design reader, on the staged diff before its first commit.

### A successful `systemctl restart` is taken to mean Atrium is up

**Found** — `scripts/deploy.sh` printed `== deployed` and exited 0 once `systemctl --user restart atrium` returned, which is when the unit has started, not when Atrium is serving; a pulled import Atrium cannot resolve ends the whole process a moment later, after the deploy has said it succeeded.

**Done when**

- [x] The pull adds an import missing from Atrium's import map, so Atrium exits during startup after the restart → the deploy exits non-zero, says Atrium is not running, and does not print `== deployed`
- [x] Atrium starts and stays up → the deploy exits 0, as now
- [x] `systemctl` itself fails → the deploy exits non-zero, as now

**Not asked** — No rollback to the previous commit, no retry loop, no change to Atrium.

### On a failed step the running chamber is not left serving "the last good build"

**Found** — The script's comment and SETUP said a failed deploy leaves the chamber serving the last good build, but `server/static.ts` reads `front/` and `front/dist/app.js` from disk on every request, and the steps before the failed one are not taken back.

**Done when**

- [x] Migrate fails after a pull that changed `front/` → the comment and SETUP say the old code serves the pulled pages
- [x] Build fails after a migration that changed the schema → the comment and SETUP say the old code runs against the migrated database
- [x] Restart fails after a successful build → the comment and SETUP say the new bundle talks to the old API
- [x] Every step succeeds → pull, migrate, build, restart, exit 0, as now

**Not asked** — No staging directory or blue/green deploy, no change to how `server/static.ts` serves files.

## Review · 2026-12-08

By the cold reader, on the staged diff of the server's checkout folder.

### The record misquotes the Mac line in SETUP

**Found** — The 2026-12-08 record said the plist and SETUP's Mac line keep `~/dev/boxing-clever-gh`; SETUP's line writes it `~/dev/Boxing-Clever-gh`.

**Done when**

- [x] The 2026-12-08 record names the Mac's folder → it quotes the plist's path and SETUP's Mac line as each is written, and says they are one folder
- [x] The rest of the 2026-12-08 record, the plist and SETUP's Mac line → unchanged

**Not asked** — No change to the plist, to SETUP, or to the casing anywhere else.

## What was done

2026-12-07. The deploy script, the acceptance's second box. `scripts/deploy.sh` goes to its own checkout and runs `git pull --ff-only`, `deno task migrate`, `deno task build` and `systemctl --user restart atrium`, printing a line before each, and stops at the first that fails; five seconds after the restart it asks systemd whether Atrium is still running and fails, naming the journal, if not; it prints `== deployed` only when all of that held (the decisions above). Its comment, and `docs/SETUP.md`'s Deployment section, say what a failed step leaves behind, since the chamber reads its front end from disk on every request. SETUP's task list says why the tests may run `sh`. `tests/deploy.test.ts`, through `tests/helpers/deploy-sandbox.sh`: a deploy that succeeds pulls origin's new commit, calls migrate, build, restart and the running check in that order, in the server checkout, run from another directory, and says it deployed; a server that cannot fast-forward is left where it was with nothing called; a failed migration stops before the build, a failed build before the restart; a failed restart fails the deploy; Atrium not running after the restart fails the deploy and says so. `deno.json`'s `test` task allows `sh`. Verified by `deno task test` (404 passed, 0 failed), `deno task check` and `deno lint server front scripts tests` clean; `deno fmt --check` reports only `tests/unities-config.test.ts`, unformatted before this change. The box stays open: running the script on the Atrium server is Erez's, and should end with `== deployed` and the chamber serving the new build behind the login. The other boxes are untouched.

Reviewed by: a read-only Plan subagent carrying out `docs/reviewer.md` (no findings), and a read-only Plan subagent carrying out the Unities design reader's brief, whose two findings are the review above, answered in this commit.

## What was done

2026-12-08. The server's checkout folder, before the first deploy (decision above). `scripts/tbrb-daily.service`'s `WorkingDirectory` is `%h/dev/Boxing-Clever`, and `tests/tbrb/timer.test.ts` expects it. `docs/SETUP.md` names the folder in its list of machines, and its server commands use it: the `scp` of the database, the `ln -s` into Atrium's `chambers/` and the `systemctl --user link` of the units. The launchd plist (`/Users/erez/dev/boxing-clever-gh`) and SETUP's Mac line (`~/dev/Boxing-Clever-gh`) keep the Mac's folder, one folder on its case-insensitive disk. SETUP's server line also says that folder there is v2 and v1's clone is the Mac's, and has the server checked for an existing `~/dev/Boxing-Clever` before the first clone (the second decision above, from the design reader). `scripts/deploy.sh` needed nothing, as it goes to its own checkout wherever that is. Task 12's decision and record, which name the old folder, are left as written. Verified by `deno task test`, `deno task check` and `deno lint server front scripts tests`. No box changes: the server is still Erez's to set up, now in `~/dev/Boxing-Clever`.

Reviewed by: a read-only Plan subagent carrying out `docs/reviewer.md` (one finding, the review above, answered in this commit), and a read-only Plan subagent as design reader, whose two findings of this change are answered by the second decision above; its third, that the `scp` in SETUP needs `data/` to exist on a fresh clone, is already in HEAD and shown to Erez.

## Review · 2026-12-08, later

By the design reader, on the staged diff of the home-folder change.

### The new `mkdir -p` can hide a missing clone, or block it

**Found** — SETUP had no clone step, and its new `ssh <server> mkdir -p Boxing-Clever/data`, the first server command in it, made `~/Boxing-Clever` on a server with no clone: a later `git clone` into it then fails, and without one the symlink and the units point at a folder with no repo. Before, the bare `scp` failed instead.

**Done when**

- [x] A fresh server, SETUP followed in order → the repo is cloned to `~/Boxing-Clever` first, then `data/` is made in it and the database copied there
- [x] No clone yet, the `mkdir` run anyway → it fails and makes no folder
- [x] A server already cloned → the clone step is not repeated by anything else in SETUP or the deploy

**Not asked** — No install script, no change to `scripts/deploy.sh`.

## Review · 2026-12-08, by the cold reader

By the cold reader, on the staged diff of the home-folder change.

### The new decisions reverse D226 and D227 only in prose

**Found** — The decisions on `~/Boxing-Clever` and on dropping the v1 check said in their text that they supersede D226 and D227, but carried no `Supersedes:` line, which `tasks/README.md` names as the only way a decision is reversed.

**Done when**

- [x] `docs/DECISIONS.md` compiled → D228 ends with `Supersedes: D226` and D229 with `Supersedes: D227`
- [x] D227's leaving CLAUDE.md as written, and D226's Mac clone at `~/dev/Boxing-Clever-gh` → still standing, as D228 and D229 say in prose
- [x] The decision on making `data/` (D230) → no `Supersedes:` line
- [x] `docs/PLAN.md` compiled → unchanged

**Not asked** — No edit to D226 or D227, to task 12's decisions, or to the compiler.

## What was done

2026-12-08, later. The server's folders, again (the three decisions above): Atrium is `~/Atrium` and this repo `~/Boxing-Clever` on the server, in the home folder, not `dev/`. `scripts/tbrb-daily.service`'s `WorkingDirectory` is `%h/Boxing-Clever`, and `tests/tbrb/timer.test.ts` expects it. `docs/SETUP.md`: the server's line in the list of machines names both folders and says v1 was only on the Mac, in place of the check for a v1 tree; the toolchain table gives Atrium's folder on each machine; the database section clones the repo to `~/Boxing-Clever` first, which SETUP never said, then makes `Boxing-Clever/data` (without `-p`) and copies into it (review above); the symlink is `ln -s ~/Boxing-Clever ~/Atrium/chambers/boxing`; the TBRB section's `systemctl --user link` and the service's folder use `~/Boxing-Clever`. `scripts/deploy.sh`'s comment says Atrium is `~/Atrium` on the server; its code is unchanged, as it goes to its own checkout. The Mac's lines and the launchd plist are unchanged. Verified by `deno task test`, `deno task check` and `deno lint server front scripts tests`. No box changes.

Reviewed by: a read-only Plan subagent carrying out `docs/reviewer.md`, whose one finding is the cold reader's review above, answered in this commit; and a read-only Plan subagent as design reader, whose one finding, this change's, is the review before it, answered in this commit.

## What was done

2026-12-08, last. Atrium's chamber folder on the server (decision above). `docs/SETUP.md`'s "Mounting in Atrium": the symlink is `ln -s ~/Boxing-Clever ~/Atrium/core/chambers/boxing`, the `chambers.json` entry `"/core/chambers/boxing/"`, with why the path must match (Atrium imports `mod.ts` from it at startup), the import map's entries named (`hono`, `zod`; not `lit-html`), and the symlink showing as untracked in Atrium's `git status`. `docs/SPEC.md`'s deployment line says `core/chambers/` on the server. Docs only: no script, test or code changes. Verified by `deno task record` and `deno task test`. No box changes.

Reviewed by: a read-only Plan subagent carrying out `docs/reviewer.md`: all five questions hold, no findings. Docs only, so no design reader.

## Review · 2026-12-08, the sudo restart

By the design reader and the cold reader, on the staged diff of the sudo restart.

### The password is asked only after the pull, migration and build

**Found** — `scripts/deploy.sh`'s first `sudo` was the restart: a refused password or a run with no terminal stopped the deploy there, half deployed.

**Done when**

- [x] sudo refuses → the deploy stops before the pull, with the server unchanged
- [x] sudo accepts → pull, migrate, build, reload, restart, check, as before

**Not asked** — No sudoers rule.

### Nothing stops the deploy being run with sudo

**Found** — Run as root, the pull, migration and build left root-owned files and the user reload missed the user's units; only SETUP said not to.

**Done when**

- [x] Run as root → the deploy refuses before anything, and says to run it as yourself
- [x] Run as the user → as before

**Not asked** — No check of Atrium's own unit (decision above).

### The TBRB unit still says Atrium is a user unit

**Found** — `scripts/tbrb-daily.service`'s comment said "A user unit, as Atrium is".

**Done when**

- [x] The comment → says the unit is a user unit linked from the checkout, not that Atrium is one
- [x] The unit's directives and `tests/tbrb/timer.test.ts` → unchanged, the timer tests pass
- [x] The comment's other lines → unchanged

**Not asked** — No change to the timer unit or task 12.

### The sudo decision replaces D210's commands but supersedes only D207

**Found** — D210 named `systemctl --user restart` and `--user is-active`, which the script no longer runs, and was not superseded.

**Done when**

- [x] `docs/DECISIONS.md` compiled → the sudo decision ends with `Supersedes: D207` and `Supersedes: D210`
- [x] Its prose → says what stands from D210: the check after five seconds, the failure that says so, the `sleep` stand-in
- [x] D209 and D214 → not superseded
- [x] `docs/PLAN.md` compiled → unchanged

**Not asked** — No edit to committed decisions or the compiler.

## What was done

2026-12-08, after the first deploy. The deploy stopped at `== restart Atrium` with "Unit atrium.service not found": Atrium is a system service on the server (decision above). `scripts/deploy.sh` restarts it with `sudo systemctl restart atrium` and checks it with `systemctl is-active --quiet atrium`, naming `journalctl -u atrium` if it is down; `systemctl --user daemon-reload` for the TBRB units is unchanged, and so is the rest of the script. `tests/helpers/deploy-sandbox.sh` adds a `sudo` stand-in that logs its line and runs it, and its `systemctl` stand-in reads the command from the first argument now there is no `--user`; `tests/deploy.test.ts` expects the restart through sudo and the system-level check, with the same six cases and two more (decision above): run as root, the deploy refuses before anything, and sudo refusing the password stops it before the pull, as the script now runs `sudo -v` first. `scripts/tbrb-daily.service`'s comment no longer says Atrium is a user unit (review above). `docs/SETUP.md`'s Deployment section says what the restart runs, to run the deploy as yourself and why, that it refuses root and asks for the password before the pull, and the journal to read; its TBRB section no longer says lingering is set because of Atrium, says how to check and turn it on, and that Atrium's unit must run as Erez since both write the database. Verified by `deno task test`, `deno task check` and `deno lint server front scripts tests`. The deploy box stays open: run `~/Boxing-Clever/scripts/deploy.sh` again after pulling this; it should ask for your password before the pull and end with `== deployed`.

Reviewed by: a read-only Plan subagent carrying out `docs/reviewer.md` (two findings, the last two items of the review above), and a read-only Plan subagent as design reader (two findings of this change, the first two items; its `User=` check answered by a decision; its note that Atrium's own `CLAUDE.md` still calls Atrium a user service is Atrium's, shown to Erez).

## Review · 2026-12-08, the database through a link

By the cold reader and the design reader, on the staged diff of the real-path open.

### A database file that is itself a symlink is still refused

**Found** — `realPath` resolved only the folder, so a `BOXING_DB` naming a link to the file was handed to SQLite as a link.

**Done when**

- [x] `BOXING_DB` names a symlink to an existing database file → it opens, and a row written through it is in the target file
- [x] An existing database in a folder reached through a symlink → it opens, the file at the real path, as before
- [x] A database not yet made, in a folder reached through a symlink → made in the real folder, as before
- [x] A database by its real path → opens as before
- [x] `:memory:` → passed as it is, the in-memory tests pass
- [x] The database's folder does not exist → opening fails, as before

**Not asked** — No setting in Atrium, no change to `databasePath` or its callers, no handling of a dangling link, no schema change.

### Paths SQLite reads as other than a file

**Found** — The design reader: an empty `BOXING_DB` and `file:` URIs would be resolved as folders. Checked on the Mac: Deno refuses an empty path outright ("Empty path is not allowed"), and under the tasks' permissions it does not open a `file:` URI either ("unable to open database file", the URI read as a path), with or without this change; so neither worked before, and neither is handled here.

**Done when**

- [x] An empty path → refused by Deno, as before
- [x] A `file:` URI → not opened, as before

**Not asked** — No support for `file:` URIs; no change to `databasePath`.

### The comment said "a symlink anywhere in" the path

**Found** — The design reader: a link in the system's part of the temp path (`/var` on the Mac) is accepted, so "anywhere" overstated what was seen.

**Done when**

- [x] The comment, SETUP and the decision → say what was seen: a path through a link such as Atrium's is refused

**Not asked** — No study of exactly which links Deno refuses; the fix resolves all of them.

## What was done

2026-12-08, the first mounted run. Mounted, the chamber answered every API call with "internal error": run inside Atrium on the server, the error was `unable to open database file: /home/erez/Atrium/core/chambers/boxing/data/boxing.db`, a file that is there, owned by Erez. Deno's `node:sqlite` refuses a path with a symlink in it, and Atrium reaches the chamber through one (decision above). `server/db/connection.ts`'s `openDatabase` opens the file by its real path, a link to the file resolved too, and a file not made yet by its folder's real path; `:memory:` as it is (review above). `tests/db/linked.test.ts`, through `tests/helpers/linked-db.ts` (a temp folder and a symlink to it, made by a `deno run` since the test may not write): a database opened through the link is written, and the row is in the file at the real path; a database not yet made, through the link, is made in the real folder; a link to the file itself opens the file it links to; a folder that does not exist still fails; by the real path it opens as before. The two linked-folder cases fail without the change and pass with it. `docs/SETUP.md`'s "Mounting in Atrium" says why. Verified by `deno task test`, `deno task check` and `deno lint server front scripts tests`. The mount box stays open: after the deploy, the chamber's pages should load their data behind the login.

Reviewed by: a read-only Plan subagent carrying out `docs/reviewer.md` (one finding, the linked file, first item of the review above) and a read-only Plan subagent as design reader (its findings in the other two items; its note that the comment's "mod.ts makes it" holds only for the chamber and the migration is answered in the comment). The fixes were checked by the tests named in the items, not read again by a third reader.

## Review · 2026-12-08, the rerun and the log

By the design reader, then the cold reader (the last item), on the staged diff of the rerun and the log.

### The rerun's signal came from the environment, and it pulled again

**Found** — `scripts/deploy.sh` handed over with `DEPLOY_RERUN=1`: a value already set in the shell skipped the hand-over silently, and it reached every child; and the new script pulled again, so a push between the two pulls that changed the script left it running a stale copy.

**Done when**

- [x] A pull that changes the deploy → the new script runs with `--rerun`, does not pull, and runs every other step once
- [x] A pull that leaves the deploy as it was → no hand-over
- [x] `DEPLOY_RERUN` set in the environment → no effect

**Not asked** — No lock against two deploys at once.

### `testApi(getDb)` returns a database the app does not use

**Found** — With `getDb` given, `api.db` is still the fresh test database, which a test could read by mistake.

**Done when**

- [x] `testApi`'s comment → says that `api.db` is then not the app's

**Not asked** — No change to the tests that use `api.db`.

### The reread helper swallowed errors it collected

**Found** — `tests/helpers/reread-db.ts` collected logged errors and never read them, so an unexpected error there, which before reached stderr, vanished.

**Done when**

- [x] An unexpected error in that helper's app → goes to stderr, as before this change

**Not asked** — No assertion in the reread script's test.

### The first deploy that pulls this will not hand over

**Found** — The cold reader: the record and SETUP told Erez to expect the hand-over on a deploy that pulls a changed script, but the deploy that pulls this commit is still the old copy, with no hand-over, and would look like a failure.

**Done when**

- [x] The deploy that pulls this commit → the record and SETUP say it runs the old copy's steps, the same, and does not hand over
- [x] A later deploy whose pull changes `scripts/deploy.sh` → the record says what it prints: the hand-over, no second pull, every step once, `== deployed`
- [x] A deploy whose pull leaves the script as it was → one password ask, no hand-over
- [x] The script, the sandbox and its tests → as the design reader's item left them

**Not asked** — No step that updates the server's copy by hand.

## What was done

2026-12-08, two things the first mounted run showed (decisions above). `scripts/deploy.sh` notes `HEAD` before the pull and, if the pull changed the script, says so and runs the new one in its place, once, with `--rerun`, which does not pull again (review above); `tests/helpers/deploy-sandbox.sh` gains a `changed` case, where origin's new commit adds a line to the script before the migration, and `tests/deploy.test.ts` checks that the new script's line is said, it does not pull again, every step runs once, sudo is asked twice, and the deploy succeeds; and that an unchanged script is not run again. That case fails without the change. `server/api/app.ts`'s `createApp` takes a `log`, `console.error` by default, and calls it with an error that is not a schema refusal before answering 500 "internal error"; `tests/helpers/api.ts`'s `testApi` collects what is logged as `api.logged` and takes an optional database function, and `tests/helpers/reread-db.ts`, which builds an `Api` of its own, leaves the default, so an error there still reaches stderr; `tests/api/errors.test.ts`: a database that cannot be opened is a 500 "internal error" with the error logged, a second identical title is a 409 with nothing logged, and a request that succeeds logs nothing. The existing tests that provoke a 500 now log into `api.logged` and print nothing. `docs/SETUP.md`'s Deployment section says the deploy hands over to a changed script, and where an unexpected error is written. Verified by `deno task test`, `deno task check` and `deno lint server front scripts tests`. No box changes. On the server: the deploy that pulls this commit still runs the old copy, which has no hand-over, so it does not say it is running the new one; it runs the same steps. A later deploy whose pull changes `scripts/deploy.sh` should say `== the pull changed the deploy: running the new one`, then `== pulled by the deploy that handed over`, run every step once and end with `== deployed`; one whose pull leaves the script as it was asks for the password once and does not hand over. Any 500 should leave its error in `journalctl -u atrium`.

Reviewed by: a read-only Plan subagent carrying out `docs/reviewer.md` (one finding, the review's last item; its note that no test held the `DEPLOY_RERUN` guard is moot, the hand-over now being `--rerun` with no second pull, which the sandbox case checks), and a read-only Plan subagent as design reader, whose findings of this change are the review's other items; all answered in this commit; its note that `constraintResponse` sends SQLite's message to the client as `detail` is already in HEAD and shown to Erez.

## Review · 2026-12-08, the deploy box

By the cold reader, on the staged diff ticking the deploy box.

### The record gave Erez's word as the script's output

**Found** — The box's note and the record quoted `== deployed` as the script's last line and said the pages loaded "behind the login"; Erez wrote "deployed, pages load now".

**Done when**

- [x] The box's note and the record → give what Erez said, after running `scripts/deploy.sh` at 6889d23
- [x] "behind the login" → gone
- [x] The mount box, the changelog box and the scored-fight box → still open
- [x] The earlier records and reviews → unchanged

**Not asked** — No new check on the server.

## What was done

2026-12-08, the deploy run. The second box is ticked on Erez's word, after running `scripts/deploy.sh` on the Atrium server at 6889d23: "deployed, pages load now". The mount box stays open until Erez has checked Atrium's session script in a page (in the source before `</head>`, and no console errors); the changelog and the scored fight are still to come. No source changed; `deno task record` recompiled the plan.

Reviewed by: a read-only Plan subagent carrying out `docs/reviewer.md`, whose finding on this file is the review above, answered in this commit.

## Review · 2026-12-08, the mount box

By the cold reader, on the staged diff ticking the mount box.

### The record stated the beacon's cause as fact, and dropped its own bar

**Found** — The record and the box's note said the two console errors were Cloudflare's beacon, injected by its proxy and blocked by the browser, which nothing shown proves; and the earlier record's bar was no console errors, which this one ticked past without saying.

**Done when**

- [x] The record and the box's note → name the two errors as seen, say the tag is in neither this repo, Atrium's code nor the chamber's HTML, and give Cloudflare's proxy as inferred
- [x] The record → says the earlier bar, and why the two errors still count as injecting cleanly
- [x] The earlier records and reviews → unchanged

**Not asked** — No change to remove the beacon; no Cloudflare settings.

### "Reachable behind the login" was ticked with nothing said about it

**Found** — The injected script shows Atrium served the page, not that the chamber is behind the login: Atrium leaves a chamber on a domain outside its own public.

**Done when**

- [x] A visit with no session → sent to Atrium's login page (Erez, in a private window), and the record says so
- [x] The changelog box and the scored-fight box → still open

**Not asked** — No auth check in the chamber; no edit to Atrium.

## What was done

2026-12-08, the mount box. Ticked on what Erez showed from the browser on the deployed chamber: the pages load (with the 2026-12-08 fixes), Atrium's session script is in the page (`<script>(function(){var L='https://…/login'` … `atrium_expires` …), and the `atrium_expires` cookie is set and in the future, so the script runs rather than redirecting. The console shows two errors, both for `static.cloudflareinsights.com/beacon.min.js`: a cross-origin request that did not succeed and an integrity hash that did not match. The earlier record's bar was no console errors; these two still count as the session script injecting cleanly, as neither is the script's or the chamber's: the tag is in neither this repo, Atrium's code (read in its clone on the Mac) nor the chamber's `front/index.html`, so it was added between the server and the browser. That it is Cloudflare's Web Analytics beacon, injected by its proxy and blocked by the browser, is inferred from the URL, not shown. "Reachable behind the login" holds on Erez's check: opened in a private window, with no session, `https://boxing.<domain>/` redirected to Atrium's login page. The symlink (`core/chambers/boxing`), the `chambers.json` entry and the import map (`deno list` showed `npm:hono` and `npm:zod`) are what the chamber needs to load at all, which it does. Left: the changelog for 2.0.0 and a fight scored on the deployed chamber. No source changed; `deno task record` recompiled the plan.

Reviewed by: a read-only Plan subagent carrying out `docs/reviewer.md`, whose two findings are the review above, answered in this commit (the second by Erez's check in a private window).

## Review · 2026-12-08, the scored fight

By the cold reader, on the staged diff ticking the scored-fight box.

### The record said where the fight was scored, which Erez's words do not

**Found** — The record said the box was ticked "after scoring a fight on the deployed chamber"; Erez's message, "fight scored and finalised, compile the changelog", does not say where. The place comes from the box he was answering.

**Done when**

- [x] The record names where the fight was scored → it gives Erez's words as written, and says the deployed chamber is taken from the box he was answering, not stated by him
- [x] The rest of the record (which fight and what the scorecard holds unknown, nothing read from the server's database, no source changed) → unchanged
- [x] The box's note → unchanged

**Not asked** — No check on the server, and no reading of its database.

## What was done

2026-12-08, the scored fight. The last verification box is ticked on Erez's word, in answer to it: "fight scored and finalised, compile the changelog". That the fight was scored on the deployed chamber is taken from the box he was answering; his message does not say where. Which fight, and what the scorecard holds, he did not say, and nothing here was read from the server's database. Left: `CHANGELOG.md` compiled for 2.0.0, in the release commit that follows this one. No source changed; `deno task record` recompiled the plan.

Reviewed by: a read-only Plan subagent carrying out `docs/reviewer.md`, whose finding is the review above, answered in this commit.
