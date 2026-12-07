# Two writers on one database file wait for each other

## Context

Found 2026-12-07 by the design reader of the TBRB timer's change (task 12), and
already there before it: `openDatabase` set no busy timeout, so when two processes
write `data/boxing.db` at once, the second gets "database is locked" straight away.
On the server that is the chamber and the daily TBRB run; on the laptop it was the
dev server and the launchd job or a script. If the daily run is second it stores
nothing that day; if a save is second, the save fails. Erez, asked whether to fix
it before the deploy: "Yes, fix it".

**Promise.** A save never fails because the daily rankings run happened to be
writing at the same moment, and the daily run is never lost to a save.

**Acceptance.**
- [x] Claude: a write that finds another process mid-write waits for it and goes through, also in a transaction that reads before it writes (test)
- [x] Claude: a write still locked out after the wait fails with "database is locked" and writes nothing, rather than hang (test)
- [x] `deno task test` and `deno task check` run green by Claude

## Decisions

### 2026-12-07 · A five-second busy timeout, and transactions that take the write lock at BEGIN

**Decision** — `openDatabase` sets `PRAGMA busy_timeout = 5000` (`BUSY_TIMEOUT_MS`), and `transaction`, `rehearse` and each migration begin with `BEGIN IMMEDIATE`.
**Rejected** — The timeout alone: a plain `BEGIN` takes the write lock at the first write, and SQLite answers a transaction that has read and then finds another process writing with "database is locked" at once, without waiting, since waiting there could deadlock. WAL mode, which lets readers and a writer run together but keeps a `-wal` file beside the database, so copying `boxing.db` alone (SETUP, "The database on the server") would no longer be the whole of it. Retrying in the callers.
**Why** — Every write here is short, a save or a day's lists, so five seconds is far longer than one waits for the other, and short enough that a stuck writer shows as an error rather than a hung request. Taking the lock at BEGIN makes the wait cover every transaction, whatever it reads first.

## Review · 2026-12-07

By the cold reader, on the staged diff before its first commit. The design reader found nothing this change added; its two findings were already in HEAD and are shown to Erez, not answered here: two processes applying the same pending migration at once (the second now waits, then fails on the version already applied, where before it failed at once), and a save still locked out after the wait reaching the browser as a 500 "internal error" rather than as busy.

### The first busy test passes without showing the writer ever met the lock

**Found** — `tests/db/busy.test.ts`: the writer was started after the holder said it held the lock, and nothing checked that it asked for the lock before the holder let go; a writer slow to start would find the file free, and the test would pass with no waiting in it.

**Done when**

- [x] The writer starts while the holder has the write lock, in a transaction that reads and then writes → the test passes, and checks that the writer asked for the lock before the holder's commit and got it only after, both rows there
- [x] The writer starts after the holder has committed → the first test fails
- [x] The holder keeps the lock longer than `BUSY_TIMEOUT_MS` → the writer exits 1 with "database is locked" and only 'held' is stored, as before

**Not asked** — No change to `connection.ts` or `migrate.ts`, no new test dependency, no `--allow-write` on the test task.

## What was done

2026-12-07. `server/db/connection.ts`: `openDatabase` sets the busy timeout (`BUSY_TIMEOUT_MS`, five seconds); `transaction` and `rehearse` begin with `BEGIN IMMEDIATE`; `server/db/migrate.ts` begins each migration the same way (the decision above). `docs/SPEC.md`'s Architecture line on transactions says so. `tests/db/busy.test.ts`, with each side a process of its own (`tests/helpers/busy-db.ts`, since the test may not write): one process holds the write lock a second while another, in `transaction`, reads and then writes, and the second, having asked for the lock before the first's commit, gets it only after and both rows are there (each side reports its clock); held longer than the timeout, the second fails with "database is locked" and writes nothing. Against the connection module as it was, the first test fails with "database is locked". Verified by `deno task test` (408 passed, 0 failed), `deno task check` and `deno lint server front scripts tests` clean.

Reviewed by: a read-only Plan subagent carrying out `docs/reviewer.md`, whose finding is the review above, answered in this commit; and a read-only Plan subagent carrying out the Unities design reader's brief, which found nothing this change added.
