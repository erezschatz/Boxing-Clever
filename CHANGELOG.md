# Changelog

## 2.0.0 — 2026-12-08

### 00 · Skeleton and documentation

2026-10-31. Kickoff interview answered in conversation and written into
`docs/SPEC.md`, `docs/DECISIONS.md` (D1–D15) and `docs/PLAN.md`; the
predecessor studied in `~/dev/Boxing-Clever` and described in
`docs/BOXING-CLEVER-V1.md`; the Numbers sheet measured (218 events, 1,103
bouts, 2,211 fighter rows) and its shape written into `docs/IMPORT.md`;
Atrium's chamber contract read from `~/dev/Atrium` and written into SPEC.
The runbook was carried out for the strict staging — see Notes above for the
roles, the two Deno deviations and the verification output.

Commit `9785b17` is the skeleton. It carries source (`mod.ts`,
`scripts/compile-changelog.mjs`) with no change under `tests/`, which the gate
would refuse: it was made from a clone where the hook was not yet active, and
it is the adoption commit the runbook (§1.2) allows as one scene. The gate's
own tests live in `.claude/hooks/`, outside the `tests/` role, on purpose.

Remote: `github.com/erezschatz/Boking-Clever` as created (the name has a
typo; renaming it on GitHub keeps redirects — D15 names the intended
`Boxing-Clever`). Local clone `~/dev/boxing-clever-gh`, hooks path set.

Verified: a fresh read of the repo answers what the app is (SPEC), what was
decided (DECISIONS), what comes next (PLAN → tasks/01). Erez has not yet run
anything on his machine; that is task 01.

Recorded in `ef18f66`.

2026-11-02. `.githooks/pre-commit` had been committed as mode 100644 in
`9785b17`, so git ignored it in this clone ("not set as executable"). Since
then only Claude Code's `PreToolUse` gate has checked commits. Commits from a
shell or an editor were not checked. The test in the Notes above ran in
Claude's workspace, where the bit must have been set on disk without being
recorded in git. The file is now 100755 in the index. Verified on the Mac
with `git hook run pre-commit`: a staged source-only probe to `mod.ts` is
refused with exit 2 ("no test change; no doc change; no task change"), and
the mode change alone passes with exit 0. The probe was reverted.

Recorded in `0ae2cf1`.

2026-11-14. The Unities runbook upgraded to the master copy dated 2026-11-11 (0.4.0) and carried out again; the staging stays strict. `docs/UNITIES.md` is replaced byte for byte; the old copy had no date line.

- `.claude/hooks/check-unit.mjs` is Appendix A with this repo's block carried over (roles, `REQUIRED`, `RELEASE_FILES`, the Deno changelog command) plus `retired: /^$/` (no tombstones: adopted as a new project) and a `RECORD_CHECK` that runs the record compiler through Deno, like everything else here. New checks: acceptance boxes naming an outcome are refused (every existing task file was scanned and passes); a `## What was done` section a commit adds must end with `Reviewed by:`; review items need **Found** / **Done when** (`case → outcome`) / **Not asked**; `docs/DECISIONS.md` and `docs/PLAN.md` must equal the compiler's output and their hand-written heads are locked.
  The compiled files no longer count as a commit's doc change. One local deviation: a record is recognised as new by its body, not its heading (D51).
- `.claude/hooks/check-unit.test.mjs` is Appendix J with this repo's paths; the three tests about retired files are left out, since there are none, and one test added for D51.
- `scripts/compile-record.mjs` is new (Appendix K) with `deno task record`; `scripts/compile-changelog.mjs` now drops the `Reviewed by:` line from the changelog (Appendix F). Both compilers are excluded from `deno fmt`.
- `docs/DECISIONS.md`: D1–D47 stay as they were, as the hand-written head; only its intro paragraph changed, to say where new decisions are written. The four decisions above compile as D48–D51.
- `docs/PLAN.md`: the step table is gone (every row had its task file; the one-line summary each row carried is dropped, since each task's promise and acceptance say the same) and the steps are compiled with derived status; the milestones, the not-in-phase-1 list and the D40 paragraph on v1 moved, as written, into "The plan as it stood" (D49). The out-of-order list stays in the intro, frozen as of today; the intro now says what is compiled.
- `CLAUDE.md`: the strict Unities paragraph of the new runbook (decisions in task files, compiled record, review items) and *Read first* items 2 and 3 say DECISIONS and PLAN are read, never written. `tasks/README.md` and `tasks/_template.md` follow Appendix D, keeping the `NN-` naming and no tracker. `docs/working-on-a-task.md` gains decisions in the task file, the `Reviewed by:` line, `deno task record` and a section on review rounds. `docs/SETUP.md` lists `deno task record` and why `deno task test` now has `--allow-run=deno`.
- `tests/record.test.ts` with its fixture `tests/fixtures/record/` (D50).

Unchanged: `.claude/settings.json` (`Stop` and `PreToolUse` already call the script with the right permissions), `.githooks/pre-commit`. No CI, so no `--pr` gate, as before. No `CHANGELOG.md` and no tag yet.

Verified in Claude's workspace (Deno 2.9, Node 22): `node --test .claude/hooks/check-unit.test.mjs` 33/33; `deno task test` 186/186; `deno task check` clean; `compile-record --check` exits 0; `--branch` on a clean tree prints nothing; a staged source-only probe under `server/` is refused with exit 2 and was removed. Nothing in the app changed, so there is nothing for Erez to run in the browser; the next real commit is the first one the new gate judges.

Recorded in `5ddc6d0`.

2026-11-15. The Unities runbook upgraded to the master copy dated 2026-11-15 (0.5.1) and carried out again. The staging stays strict, and the agent question is answered: Claude Code only (D52).

- `docs/UNITIES.md` is replaced byte for byte (was 2026-11-11 · 0.4.0).
- `.claude/hooks/check-unit.mjs`: the `--codex` flag from Appendix A. It is taken out of the arguments before the mode and base are read, and an adapted `Stop` under Codex continues the turn once (`decision: "block"`) where Claude Code gets `additionalContext`. `AGENTS.md` joins `README.md` and `CLAUDE.md` in the `doc` role. The per-repo block (roles, `docs/reference/` exclusion, Deno commands) and the D51 deviation are unchanged.
- `.claude/hooks/check-unit.test.mjs`: the three Codex tests from Appendix J are appended unchanged.
- `docs/reviewer.md` is new: the reader's brief from Appendix G (three questions, and findings in the review-item shape).
- `CLAUDE.md`: the Unities paragraph is now the 0.5.1 strict text from Appendix E. The reading is part of the unit, and the reader is a read-only subagent, never the author, carrying out `docs/reviewer.md`. `docs/working-on-a-task.md` *Finishing* opens with the four as one unit and says who the reader is, that what it finds goes into the task file, and that the gate checks the `Reviewed by:` line but not the reading.
- `docs/DECISIONS.md` recompiled (D52); `docs/PLAN.md` unchanged in content.

Not installed: 4.10 (no `AGENTS.md`, no `.codex/`), per D52. `.claude/settings.json`, `.githooks/pre-commit` and the compilers are unchanged; the runbook changed none of them.

Verified in Claude's workspace: `node --test .claude/hooks/check-unit.test.mjs` 36/36; `deno task test` 186/186; `deno task check` clean; `compile-record --check` exits 0. Nothing in the app changed, so there is nothing for Erez to run in the browser.

Recorded in `70d8fa2`.

2026-11-19. The Unities runbook upgraded to the master copy dated 2026-11-19 (0.5.5) and carried out again. The staging stays strict (D12) and Claude Code is still the only agent (D52); nothing was asked again.

- `docs/UNITIES.md` is replaced byte for byte (was 2026-11-15 · 0.5.1).
- `.claude/hooks/check-unit.mjs`: `--pr` now takes the target, not a base. It refuses a target the checkout does not know (exit 2) instead of skipping it as one that has not adopted, finds the merge base of target and `HEAD` itself, and stops with an error when there is none. `--pr` no longer reads stdin, so a caller that leaves a pipe open does not hang it. The per-repo block and the D51 deviation are unchanged. Nothing here calls `--pr` (no CI), so the changed argument breaks no caller.
- `.claude/hooks/check-unit.test.mjs`: Appendix J's three new tests, appended unchanged: an unknown target is an error; what the target did after the branch forked is not the PR's doing; a PR with no common history stops.
- The licence line (MIT, unities) is added as the second line of `check-unit.mjs` and `check-unit.test.mjs`; the runbook now counts it as part of the fixed text. It is not added to `scripts/compile-record.mjs` or `scripts/compile-changelog.mjs`, whose only change in 0.5.5 it is (D66).

Each hook file was brought up by applying the difference between the 0.5.1 and 0.5.5 copies of its appendix as a patch to the installed file, so this repo's adaptations stay as they were; both applied cleanly.

Not installed: the runbook's new 4.11 installs nothing (it is what each binding enforces and the limits), and its CI change concerns the adapted staging's pipeline, which this repo does not have. `scripts/`, `CLAUDE.md`, `docs/reviewer.md`, `.claude/settings.json`, `.githooks/pre-commit` and `docs/PLAN.md` are unchanged; Appendices E and G did not change. `docs/DECISIONS.md` is recompiled for D66.

Verified in Claude's workspace: `node --test .claude/hooks/check-unit.test.mjs` 39/39; `deno task test` 198/198; `deno task check` clean; `compile-record --check` exits 0. Nothing in the app changed, so there is nothing for Erez to run in the browser.

Recorded in `df75340`.

2026-11-19. The licence line from the 0.5.5 runbook is the second line of `scripts/compile-record.mjs` and `scripts/compile-changelog.mjs`. With it, both files equal Appendices F and K once this repo's own adaptations are set aside. Nothing else in them changed, and there is no test, because a comment has no behaviour to test. Erez commits this with `--no-verify`, since the gate wants a `tests/` change and a doc change with any `scripts/` change, and gets neither here. That is the decision above, which supersedes D66; `docs/DECISIONS.md` is recompiled and gains it as D67, whose `Supersedes: D66` line is the link; D66's own entry is unchanged.

Verified in Claude's workspace: `deno task record` then `compile-record --check` exits 0; `deno task test` 198/198; `deno task check` clean; `node --test .claude/hooks/check-unit.test.mjs` 39/39. Nothing in the app changed.

Recorded in `cce1df8`.

2026-11-28. The Unities runbook upgraded to the master copy dated 2026-11-22 (0.6.5) and carried out again, by its 5.5: the scripts stop being copies of listings with this repo's values written into them and become the plugin's files, with the values in one configuration file. The staging stays strict (D12) and Claude Code is still the only agent (D52); neither was asked again. Erez approved the report on 2026-11-28 before anything was written.

- `docs/UNITIES.md` is replaced byte for byte (was 2026-11-19 · 0.5.5).
- `.claude/hooks/check-unit.mjs`, `.claude/hooks/check-unit.test.mjs`, `scripts/compile-record.mjs` and `scripts/compile-changelog.mjs` are replaced by the files in the plugin's `files/` folder, unedited. `.claude/hooks/unities.manifest.json` is new: the plugin's version and the hash of each of the four. The gate now refuses a scene that touches one of them when it differs from its hash.
- `.claude/hooks/unities.json` is new and holds what the old gate's per-repo block held: `scene` `commit`; the six role rules (source `server/`, `front/`, `scripts/`, `mod.ts`; test `tests/`; doc `docs/` except `docs/reference/`, with `README.md`, `CLAUDE.md`, `AGENTS.md`; task files; `CHANGELOG.md` shared; nothing retired); `required` test, doc, task; `base` `origin/main`; `releaseFiles` `CHANGELOG.md` and `deno.json`; and `run`, the Deno invocation the gate uses for both compilers (second decision above). `run` is the one value not carried as it was: the old block's changelog line also had `--allow-write=CHANGELOG.md`, which `run` leaves out because the gate's dry run never writes, and the old record check had `--allow-read` alone. No `changelog.recorded` and no `plan`: the old compilers equalled their 0.5.5 listings, so both defaults hold.
- Local changes found against the 0.5.5 listings: one, the `isNew` rule of D51 with its test, dropped because the master now covers the case (first decision above, superseding D51). The other differences in the old test file were this repo's fixture values and the order of the Codex tests, which the new file, carrying its own fixture, makes moot.
- `tests/unities-config.test.ts` is new (third decision above). `docs/working-on-a-task.md` says the scripts are the plugin's and never edited here, where the repo's values are, and that the gate run from a shell is given no stdin.

Unchanged: `.claude/settings.json`, `.githooks/pre-commit` and the tasks in `deno.json` (the invocations and their permissions are as they were), `CLAUDE.md`, `tasks/README.md`, `tasks/_template.md` and `docs/reviewer.md` (Appendices D, E and G give the same text as before). `docs/DECISIONS.md` is recompiled for the three decisions; `docs/PLAN.md` is recompiled and does not change.

Old gate against new, each in a scratch clone of this repo at `1681c1f`, `--staged`, strict:

- a source-only probe (`server/_unities_probe`) → both exit 2, "no test change; no doc change; no task change";
- `CHANGELOG.md` written by hand → both exit 2, "shared file edited directly: CHANGELOG.md";
- a complete scene whose record, appended to this file, has no `Reviewed by:` line → both exit 2 with that one refusal, for the new record only.

They agree on all three. No complete scene was passed through the old gate; the new one passed this commit.

Verified in Claude's workspace (Deno, and Node for the gate's tests): the probe is refused by the new gate in the repo itself and by `.githooks/pre-commit`; a line appended to `scripts/compile-record.mjs` in a temporary index is refused as "planted file edited" and the file restored; `compile-record --check` exits 0; `deno task changelog --dry-run` compiles; `.claude/settings.json` parses with `Stop` and `PreToolUse`; `node --test .claude/hooks/check-unit.test.mjs` 84 tests, 83 pass, 1 skipped (the manifest test that runs only in the plugin's own repository); `deno task test` 292/292; `deno task check` clean. `deno lint` reports 5 problems, all in the two planted hook files (2 before this change, in the same files); they are not fixed here because the files are not edited here. Nothing in the app changed, so there is nothing for Erez to run in the browser. The fresh-session test of Phase 6 step 3 was not run.

Recorded in `61279d4`.

2026-11-28. `deno lint` no longer reads `.claude/`: `lint.exclude` in `deno.json` names it (decision above). The five problems it reported were all in the two planted hook files, which are not edited here. `docs/SETUP.md` says so on its `deno lint` line. Nothing else changed; no source, so no test.

Verified in Claude's workspace: `deno lint` reports no problems; `compile-record --check` exits 0 after recompiling for the decision.

Recorded in `38ec046`.

2026-12-02. The Unities runbook upgraded to the master copy dated 2026-12-01 (0.7.2) and carried out again. The staging stays strict (D12) and Claude Code is still the only agent (D52); neither was asked again. Erez approved the plan on 2026-12-02 before anything was written, and chose to drop `/bin/sh` (decision above, superseding D160).

- `docs/UNITIES.md` is replaced byte for byte (was 2026-11-22 · 0.6.5). The four planted scripts and `.claude/hooks/unities.manifest.json` are replaced by the plugin's `files/`, unedited. The old copies equalled their 0.6.5 hashes, so no local change was lost.
- What 0.7.2 changes in how the gate behaves here: the `Stop` hook no longer refuses a turn in strict; it says what the commit will still refuse and lets the turn end, since a turn may end to ask. `git commit` still refuses. A task file that is only touched, with no `## What was done` added, is now refused as "no record". The scripts start git with `spawnSync`, never through a shell.
- `/bin/sh` leaves every invocation: `run` in `.claude/hooks/unities.json`, both hooks in `.claude/settings.json`, `.githooks/pre-commit`, and `deno task changelog` in `deno.json`. `docs/SETUP.md` and `docs/working-on-a-task.md` give the new permission line. `tests/unities-config.test.ts` gains a test that every one of those `--allow-run` lists names only `git` (and `deno` for the gate's hooks), and that `deno task record` starts nothing. Putting `/bin/sh` back into `run` makes the test fail; it was tried and restored.
- Rewritten for the new rules (Appendices D, E, G and 5.3's reading of the heads): the Unities paragraph of `CLAUDE.md` says the commit refuses, the Stop hook only tells, a scene ends at its commit and an unsure agent stops to ask, and that the agent ticks the boxes it checked and hands Erez only those it cannot check without running the app. `docs/working-on-a-task.md` says the same, in its own words. `docs/reviewer.md` says the reader reports which boxes hold and whoever asked ticks them. `tasks/README.md` adds the "recorded" status, the rule that a record may be corrected but not added to, and the rule on boxes that wait on something outside the project.
- The status sentence in the head of `docs/PLAN.md` and in `CLAUDE.md` said a record makes a task done. Under 0.7.2 a record with a box still open is "recorded, N boxes open", so both are rewritten. The compiled plan changes accordingly: 11 tasks that read "done" now read "recorded" with their open boxes (12, 13, and nine unnumbered tasks). Their boxes are not touched here. The head of `docs/DECISIONS.md` says nothing 0.7.2 makes wrong and is left as it was.
- Added at Erez's request on 2026-12-02, after the first reading: his change to `deno.json`'s import map, `hono` from `npm:hono@4` to `npm:hono@^4.13.23` and `zod` from `npm:zod@4` to `npm:zod@^4.6.7`. Both stay on major 4 and only raise the lowest version accepted; no dependency is added, so the Stack table in `docs/SPEC.md` is unchanged. And the one problem `deno lint` reported: the unused `type Side` import in `server/rules/records.ts` is removed. Nothing else in that file changes, so nothing in its behaviour does.

Verified in Claude's workspace (Deno 2.9, Node for the gate's tests): `deno task test` 390 passed, 0 failed; `deno task check` clean; `deno lint` (Deno 2.9.8) reported 1 problem, `no-unused-vars` for `type Side` in `server/rules/records.ts:9`, there since d635ff9; with the import removed it reports none; `deno task check-unit-test` 113 tests, 112 pass, 1 skipped (the manifest test that runs only in the plugin's repository); `compile-record --check` exits 0; `deno task changelog --dry-run` compiles without `/bin/sh`. A source-only probe staged on its own is refused by `.githooks/pre-commit` (exit 2, "no test change; no doc change; no task change"). The `Stop` hook with this scene unfinished answered with `additionalContext` naming what was missing, and exit 0. Nothing in the app changed, so there is nothing for Erez to run in the browser.

Recorded in `e734423`.

2026-12-07. The Unities runbook upgraded to the master copy dated 2026-12-07 (0.8.0) and carried out again. The staging stays strict (D12), and Claude Code is still the only agent (D52); neither was asked again. Erez approved the upgrade on 2026-12-07 before anything was written, and answered the one new question: a design reader reads each commit that changes source (decision above).

- `docs/UNITIES.md` is replaced byte for byte (was 2026-12-01 · 0.7.2). The four planted scripts and `.claude/hooks/unities.manifest.json` are replaced by the plugin's `files/`, unedited. The old copies equalled the 0.7.2 masters byte for byte, so no local change was lost.
- What 0.8.0 changes in the scripts here: the gate, the changelog compiler and the record compiler find the repository root on their own, so a hook or a run started in a subfolder gives the same answer as at the root. Outside a repository the gate stops and says so. No permission changes: the gate asks git for the root, which it is already allowed to run, and the record compiler walks up looking for `.git` without starting anything. `deno task record` still runs at the root, because Deno resolves `--allow-write=docs` from the folder it was started in.
- `docs/reviewer.md` asks five questions, not three. It adds 4, whether the acceptance boxes the diff ticks hold in the code path (and the Promise, where the last box is ticked), and 5, whether the diff does work that nothing in the task asked for or recorded. "For question 2" becomes "for questions 2 and 4". This repo's own sentence on who ticks the boxes stays.
- The design reader: `"designReader": true` in `.claude/hooks/unities.json`; Appendix E's sentence in the strict paragraph of `CLAUDE.md`; the same step in `docs/working-on-a-task.md`, in its own words, with a line in its checklist. `tests/unities-config.test.ts` gains a test that the configuration holds `true` and that `CLAUDE.md` gives the diff and the `## Context` to a design reader. Taking the sentence out of `CLAUDE.md` makes the test fail, and so does setting the value to `false`. Both were tried and restored.

Verified in Claude's workspace (Deno 2.9.8, Node for the gate's tests): `deno task test` 398 passed, 0 failed; `deno task check` clean; `deno lint` no problems; `deno task check-unit-test` 121 tests, 120 pass, 1 skipped (the manifest test that runs only in the plugin's repository); `compile-record --check` exits 0 at the root and when started from `server/`. Nothing in the app changed, so there is nothing for Erez to run in the browser.

Recorded in `1e5f798`.

### 01 · Toolchain green

2026-10-31. `mod.ts` is the chamber (`{domain, displayName, fetch}` over a
Hono app) with no `import.meta.main` block: `deno serve --watch` runs the
default export for development, which is also why Deno's "did you mean deno
serve" warning went away. `server/static.ts` serves `front/` with an
`index.html` fallback so the repo runs without Atrium checked out (SPEC
*Atrium* edited to match). Unregistered `/api/*` paths are 404 (in the spirit of D5, which
covers missing single resources) rather than falling through to the page;
the contract test states it.
`tests/health.test.ts` is the first tier-2 file, on `node:assert/strict`;
`@std/assert` was dropped (jsr.io is unreachable from Claude's workspace and
the built-in is enough). `deno fmt` covers code only; Markdown and the
runbook's verbatim scripts are excluded. `deno.lock` untracked, as in Atrium.
Deno version policy: current stable, floor 2.9, never pinned (SETUP).

Verified by Erez on the Mac, 2026-10-31, Deno 2.9.7: `deno task dev` serves
the placeholder and `/api/health`; `deno task test` 3/3; `deno task check`,
`deno lint`, `deno fmt --check` clean. Atrium mount deferred (D16).

Recorded in `58b4ac9`.

### 02 · Schema, migrations, database modules

2026-11-02. `server/migrations/001-schema.sql` creates the twelve tables of
SPEC *Data model* with the checks box 1 names. `002-weight-classes.sql`
seeds the 18 classes in v1's seed order with explicit ids 1–18. v1's seed
had no ids, so the importer matches classes by name. Heavyweight's limit is
null and kg is computed from lbs (D17).

The schema also refuses shapes no valid card could have (D18):
- weight units outside `lbs`/`kg`/`st`;
- negative record counts and negative TBRB ranks;
- `scheduled_rounds` outside 1–15, and `result_round` below 1;
- deduction points outside 1–10;
- an import source other than `v1`/`sheet`;
- invalid ISO dates on `event.date` and `tbrb_snapshot.snapshot_date`
  (`date IS date(date)`, because a CHECK passes on NULL);
- a decision type without a winner, or a winner without one;
- a finalised bout without a result;
- the same fighter on both sides;
- a deduction in a round with no `round_score` row for that side
  (a composite foreign key).

`corner_a` is nullable for imports, which do not record corners (SPEC
edited). An alias is unique across fighters (new D19). A TBRB name appears
once per class per date. Bouts cascade from events, and a bout's card and
titles from the bout. A fighter with bouts cannot be deleted. TBRB rows lose
their link when their fighter is deleted. `title.status` is unchecked text,
as in v1 (Active, Interim, Silver, Diamond); who held the belt is
`bout_title.holder_side`.

`server/db/connection.ts` opens the file with `PRAGMA foreign_keys = ON`. It
resolves the default `data/boxing.db` from the module, not the working
directory (SETUP edited). `server/db/migrate.ts` applies each pending file
together with its `schema_version` row in one transaction per file, so a
failed file leaves the previous version. That is box 3's "inside a
transaction"; SPEC *Architecture* now says it per file. The runner takes its
migration list as a parameter, so the rollback is tested without disk.

There is one module per table under `server/db/`. Each has insert and list,
plus get, whole-row update and delete where the API reads or changes one row.
SPEC *Architecture* and *Data model* now name the modules, the snapshot,
result and judge column names, and the constraints split (D18). Left for
later:
- snapshot writes, finalise and merge (tasks 04–05);
- an import-batch column on `bout`, which tasks 10–11 add in their own
  migration if the audit trail needs one;
- deleting a finalised bout, which leaves records out of step; filed as
  `tasks/delete-finalised-bout.md`.

Tests:
- `tests/helpers/db.ts` gives a migrated `:memory:` database.
- `tests/db/migrate.test.ts`: every SPEC table present, a re-run is a no-op,
  a failed file is rolled back, and the seed's names, order, ids, kg and
  Heavyweight.
- `tests/db/tables.test.ts`: round trips (including the rows of the SPEC
  KO-in-round-2 card, though not its finalise), exact-only alias lookup, and
  each refusal above.

Run by Claude on the Mac, Deno 2.9.8: `deno task test` 19/19, and `deno task
check`, `deno lint` and `deno fmt --check` clean. Claude also ran `deno task
migrate` twice: the first run applied 1 and 2 to `data/boxing.db`, the
second applied nothing.

Verified by Erez on the Mac, 2026-11-02: after removing `data/boxing.db`,
`deno task migrate` printed `applied 1, 2`, and `sqlite3 data/boxing.db
.tables` lists the twelve SPEC tables plus `schema_version`.

Recorded in `dd08b6c`.

### 03 · The rules

2026-11-03. Four pure modules under `server/rules/`, each citing the SPEC
section it implements:

- `decisions.ts`: the §5 table. For each of the 13 codes it holds the label,
  the winner kind (side, draw, none), the ending (stoppage, distance, either;
  new D20) and whether it counts as a KO. `decisionLabel` derives the label
  from the code, and nothing maps a label back to a code. `winnerFits`
  checks a winner against the code. `Side`, `Winner` and `DecisionType` live
  here now, and `server/db/` imports them, as it does `DeductionReason` and
  `WeightUnit`, instead of declaring its own.
- `scoring.ts`: `roundTotal` (§2) and `boutTotal` (§3) for the browser and
  the server alike. `validateCard` returns every problem as
  `{ rule, message }`:
  - a scored round is exactly the numbers 10–9, 9–10 or 10–10 (§1);
  - the rounds, in any order, are 1…n with no gaps or repeats and none
    beyond the schedule;
  - a stoppage's result round is 0–0, is the last round, and is recorded;
  - a distance decision, or an NC that was not stopped, scores every
    scheduled round;
  - deductions are 1–10 whole points, in a recorded round, with a known
    reason;
  - the winner fits the code, and the result round and the m:ss time fit
    the schedule and the round;
  - a finalised card has a result.

  A card with no rounds is valid with any result, including a stoppage with
  no round (D20). Nothing compares the totals with the decision.
- `records.ts`: `recordDelta` gives the §6 deltas for both sides and throws
  on an outcome that breaks §5. `reverseDelta` and `recordChange(before,
  after)` together cover finalise, a re-save that moves nothing, an edit that
  reverses and re-applies as one delta, and going back to draft.
  `applyDelta` and `isNoChange` serve task 05 and the recompute script. The
  record type is `FightRecord`, so it does not shadow TypeScript's
  `Record<K, V>`.
- `weight.ts`: v1's six functions under v1's names, ported test-first, with
  v1's `Number()` reading of stone parts and its pass-through for an unknown
  unit. There are two intended changes (D21): the exact pound, and
  unreadable stone input returns null instead of 0.

  It was compared once against v1's own file, from a throwaway script that
  is not kept because it needs the v1 checkout: 81,019 calls (sweep in D21).
  The only differences are kg conversions, by one cent, in 568 of them.
  `weight.test.ts` pins one of them (96.3 kg → 212.31 lbs; v1 gave 212.3).

The acceptance box "`server/rules/` imports nothing" is read as "nothing
outside the folder": `scoring.ts` and `records.ts` import `decisions.ts`.
SPEC *Architecture* now says so instead of "no imports of its own", and §5
says which card shape each code implies.

Left for later:
- IMPORT.md stores the sheet's 8- and 7-point rounds as written, and §1
  refuses them. Task 11 decides whether the importer validates with a
  relaxed rule or writes those rounds directly. Until then, any later
  `PUT /card` of such an imported bout would be refused.
- A `Card` round holds both sides, so a one-sided `round_score` row cannot
  be expressed. Task 05's mapping from rows to a `Card` must refuse such a
  row rather than fill in the missing side.

Tests under `tests/rules/` (49):
- `decisions.test.ts` (7) and `records.test.ts` (9) cover §5 and §6, one
  statement per test.
- `scoring.test.ts` (22) covers §1–4. The KO-in-round-2 worked example
  passes as SPEC states: rounds 1 and 2 are recorded, round 2 is points 0 /
  total −1, and the bout totals are 10–8. v1's three stoppage defects each
  have a test, and so do the NC shapes and mixes.
- `weight.test.ts` (10).
- `pure.test.ts` (1) fails if a rules file imports anything outside the
  folder, whether by `from`, a bare `import 'x'` or a dynamic `import('x')`,
  or touches `Deno.*` or `fetch`. Each of the four forms was planted in
  `weight.ts`, caught, and removed.

A reader that had not seen the work reviewed the diff against this record.
Its findings are fixed above: the NC shapes, unscored stoppages, string
points, round order, the import forms the purity test missed, v1 parity in
the stone parser and for unknown units, a test pinning the exact pound, and
the counts.

Run by Claude on the Mac, Deno 2.9.8: `deno task test` 68/68 (49 rules, 16
db, 3 health), and `deno task check`, `deno lint` and `deno fmt --check`
clean. Nothing here runs in the browser yet; the front end first uses these
functions in task 07.

Recorded in `78faa1b`.

### 04 · API: reference data

2026-11-04. The reference-data API, plus the API half of the guarded
bout delete (D23, `tasks/guarded-bout-delete.md`, whose first two boxes
this ticks; its dialogs are task 08, so that file stays open).

Where things are:
- `server/api/app.ts`: `createApp(db)` mounts the resources, the health
  route, the `/api/*` 404 and the front end. It takes the database as a
  function. `mod.ts` passes one that opens `data/boxing.db` (or
  `$BOXING_DB`) on first use and migrates it (new D29). It creates `data/`
  if needed, and caches the handle only after the migration succeeds. Importing the
  chamber still opens nothing.
- `server/api/http.ts`: what the resources share. `pathId` (a malformed
  id is a 404), `readBody` (zod, `400 {error, issues}`, a non-JSON body
  included) and `constraintResponse`. The last maps the schema's refusals
  in one place: a foreign key, CHECK or NOT NULL is 400 `{error, detail}`,
  a UNIQUE or primary key is 409, and anything else, a trigger's RAISE
  included, is 500 (new D30).
- One file per resource, each with its strict zod schema:
  `weight-classes.ts`, `titles.ts`, `events.ts`, `fighters.ts`, `bouts.ts`.
  - Fighters take the record they arrive with, and PATCH can correct it,
    as in v1 (new D28).
  - Merge (`:id` into `:targetId`) repoints bouts on both sides, aliases
    and TBRB rows, then deletes the duplicate, in one transaction. The
    target keeps its own record, as in v1. Merging two fighters who fought
    each other is 409, and merging a fighter into itself is 400 (D28, D30).
  - A bout is answered with its `titles` (`{title_id, holder_side}`)
    beside the row. A PATCH that sends `titles` replaces the list. A
    bout without `card_order` goes last on its card. A finalised bout's
    fighters cannot be changed (409, D30).
  - Bout DELETE: a draft goes. A finalised bout needs `?records=reverse`,
    which takes the §6 delta back off both records in the same
    transaction, or `?records=keep`; otherwise 409 and nothing changes.
    A reverse that would take a hand-corrected record below zero is 409.
    The event always stays.
  - Event DELETE is 409 while any of its bouts is finalised.
- `server/db/`:
  - `connection.ts`: `transaction()`.
  - `fighter.ts`: `setFighterRecord`.
  - `bout.ts`: `nextCardOrder`, `setBoutResult` (the result columns,
    ready for task 05's finalise), `repointBoutFighter`,
    `countBoutsBetween`, `countFinalisedBouts`.
  - `fighter-alias.ts`: `repointAliases`.
  - `tbrb-snapshot.ts`: `repointTbrbRows` and `listTbrbRowsForFighter`.
    For now only the merge test reads the second one; task 12's
    `/api/tbrb/fighters/:id` is meant to use it.
- SPEC *Architecture*, *Data model* (fighter) and *API* state the above.
  SETUP's migrate line points at D29.

Tests (`tests/helpers/api.ts` calls `createApp` over an in-memory
database through `app.request()`):
- tier 2, one or more per endpoint, with their 404s and 400s:
  `tests/api/catalog.test.ts` (weight classes, titles),
  `events.test.ts`, `fighters.test.ts` and `bouts.test.ts`;
- tier 3: `tests/api/merge.test.ts` covers the repoints, and all-or-nothing
  when a trigger makes the last step fail. `tests/api/delete.test.ts`
  covers reverse (SD, KO with its ko, draw), keep, no choice (409),
  reverse below zero, an event's last bout leaving the event, an event
  with a finalised bout refused, and a finalised bout's fighters frozen.

There is no finalise yet (task 05), so the tier-3 tests finalise with
`finaliseByHand` in the helper. It sets the result and applies
`recordDelta` to both records, as finalise will.

Left for later:
- `GET /api/fighters/:id/bouts` and `/events/:id/bouts` return bout rows
  only, with no event or opponent names. Task 06 decides whether the
  fighter card needs them joined.
- PATCHing `scheduled_rounds` below the rounds already recorded is not
  checked against the card. Task 05, which owns the card.
- Contracted weight and missed weight (D26) are not in the bout body yet.
  That is `tasks/contracted-weight-and-missed-weight.md`, before task 10.
- A merged-in finalised bout, deleted later with `?records=reverse`,
  takes a result the target never counted (D28, open for Erez; until he
  rules, use `?records=keep` for such a bout).
- The merge test's fault-injecting trigger is SQL written in a test. It is
  test-only setup, not app SQL, so it stays out of `server/db/`.
- No alias endpoints. The importers and task 12's linking create aliases.

Run by Claude on the Mac, Deno 2.9.8: `deno task test` 104/104, and
`deno task check`, `deno lint` and `deno fmt --check` clean. Smoke run,
also by Claude: `deno serve` on a fresh `$BOXING_DB` in its scratchpad
migrated the file on the first request, then served
`/api/weight-classes`, a `POST /api/events` and a 404.

Verified by Erez on the Mac, 2026-11-05: `deno task dev` started with no
errors, and `curl localhost:8890/api/weight-classes` returned the 18
classes in seed order, with Heavyweight's lbs and kg null. That was the
only endpoint he exercised by hand; the rest stand on the tests.

Recorded in `7079994`.

2026-11-05. The merge now carries the duplicate's finalised results to the
target, shown first and approved (D31, superseding D28 in part, from
Erez's choice of option 2). This builds the API boxes of
`tasks/merge-asks-before-records-move.md`. Its dialog is task 08's, so that
file stays open.

- `server/rules/records.ts`: `resultsAdded` sums what a set of finalised
  fights added to one fighter, each by the side fought on. `isNegative`
  is there for the below-zero check.
- `server/api/fighters.ts`: `mergePlan` checks the merge (404, 400 into
  itself, 409 if they fought each other) and builds the preview:
  - the target's record before and after;
  - the duplicate's record, which is dropped;
  - how many bouts (finalised among them), aliases and TBRB rows move.

  `GET /:id/merge/:targetId` returns the preview. Every `POST` needs
  `?records=add`, even when no finalised fight moves, because the
  duplicate's record is still dropped. Without it the answer is 409 with
  the preview and nothing changes. With approval, one transaction repoints
  everything, sets the target's record to the preview's `after` and
  deletes the duplicate. The answer is the preview, carried out. It
  replaces the target fighter that POST answered before; nothing in
  `front/` calls merge yet.
- `server/api/bouts.ts`: the finalised delete builds the same kind of
  preview: both fighters' records before and after a reverse, and
  `reverse_possible`. The 409s (no choice, or a reverse below zero) carry
  it. A finalised delete now answers `200` with `deleted`, the choice
  (`records`) and both records before and after; a draft delete stays
  `204`. `?records=keep` now also runs in the transaction. The
  `DecisionType`/`Winner` casts became non-null assertions on columns the
  schema sets for every finalised bout.
- The approval is not tied to the preview the user saw. If the duplicate
  gains a finalised fight in between, the POST counts it too (D31: not a
  real window for one user).
- SPEC *API*, new D31, PLAN's out-of-order list.

Tests:
- `tests/rules/records.test.ts`: `resultsAdded` over both sides and every
  result kind.
- `tests/api/merge.test.ts`: refused without approval (`''` and
  `?records=yes`) with the preview, nothing moved; an approved merge of a
  KO win adds won and kos to the target, and deleting that fight with
  reverse returns the target exactly to where it was.
- `tests/api/fighters.test.ts`: the GET preview, field by field, for a
  duplicate with no fights, and a POST without approval refused with that
  same preview. The preview with a finalised fight is checked through the
  409 in `merge.test.ts`.
- `tests/api/merge.test.ts`'s all-or-nothing test now includes a finalised
  fight, so it also checks that the target's record is rolled back.
- `tests/api/delete.test.ts`: the 409's preview, the 200's before/after
  for reverse and keep, and `reverse_possible: false` below zero.

Run by Claude on the Mac, Deno 2.9.8: `deno task test` 108/108, and
`deno task check`, `deno lint` and `deno fmt --check` clean.

Run by Claude against the standalone server (`deno serve` on port 8897,
`$BOXING_DB` in its scratchpad), 2026-11-05:
- Setup over HTTP: the duplicate Aleksandr Usyk (0-0), Oleksandr Usyk
  (21-0, 14 KOs), Dubois and a bout between the duplicate and Dubois. A
  scratch script then finalised it as a KO win for the duplicate, through
  `finaliseByHand`, since there is no finalise endpoint until task 05.
- The GET preview showed the target going from 21-0 (14) to 22-0 (15),
  with `finalised_bouts: 1`.
- POST without approval was 409 with that preview. With `?records=add` it
  was 200, the target was 22-0 (15) and the duplicate a 404.
- Deleting the bout without a choice was 409 with the before/after
  preview for both fighters. With `?records=reverse` it was 200: Usyk was
  back at 21-0 (14), Dubois at 21-2, and the event was still there.

Verified by Erez on the Mac, 2026-11-05, with `deno task dev` and curl, on
two fighters with no fights between them. The POST without approval was
409 with the preview: `record_dropped` 21-0, the target 21-0 before and
after, all counts 0. With `?records=add` it was 200 with the same summary.

Recorded in `36982e1`.

### 05 · API: the scorecard

2026-11-05. The scorecard API, with the snapshot and the record moving once
(new D32).

Where things are:
- `server/api/card.ts` holds three things:
  - `cardSchema`: the shape, strict, with `totals` refused.
  - `PUT /api/bouts/:id/card`. It checks the shape with zod and then the
    whole card with `validateCard` (`400 {error, problems}`). It works
    out the record change with `recordChange(counted, toCount)`: what the
    record holds for the bout now, and what it must hold after. A change
    that would take a record below zero is `409`. Then one transaction:
    - the snapshot, if this is the first save, taken before the result
      is counted;
    - the round rows replaced (their deductions go with them), and the
      deductions written;
    - the result and draft flag, and the judges;
    - both records, if the change moves anything.
  - `readCard` and `boutView`: the bout as the API answers it, which is
    the row, `titles` and `card`. `card` is in PUT's shape, plus
    `totals` from `roundTotal` and `boutTotal`. GET, PATCH and POST of a
    bout all answer this now; `boutJson` moved here from `bouts.ts` and
    became `boutView`.
- `server/api/bouts.ts`, PATCH:
  - a new `scheduled_rounds` is checked against the saved card with the
    rules, and is `400` if the card no longer fits. This closes the item
    task 04 left for this task;
  - a draft whose fighter is replaced has that side's snapshot cleared,
    and it is taken again at the next save (D32).
- `server/api/app.ts` mounts `cardRoutes` under `/api/bouts`, beside the
  bout routes. In the PUT body, `deductions`, `judges` and a deduction's
  `note` may be left out (none, all null, null).
- The snapshot is written one side at a time (`setSideSnapshot`). After a
  draft's fighter A is replaced, the next save retakes A only, and B keeps
  the snapshot it had even if Fury's record moved in between. The
  independent review found this; the first version retook both sides.
- A bout already finalised but with no snapshot is snapshotted with its own
  result taken off first (`recordChange(counted, null)`), so the snapshot
  is the record before the fight. Nothing creates such a bout yet; the
  imports (tasks 10–11) will (D32).
- `server/db/bout.ts`: `setSideSnapshot`, `clearSnapshot` and `setJudges`.
  `setBoutResult` came from task 04.
- `server/db/tbrb-snapshot.ts`: `rankAsOf`, the rank on a class's last
  list on or before a date, or null (D25). The snapshot reads it from the
  bout's own class for now (D32, interim). Which class's list counts is
  still Erez's question in `tasks/tbrb-rank-across-classes.md`, so that
  file's boxes stay open.
- SPEC §7 and *API* (PUT card, GET bout, PATCH) state the above.

Tests:
- `tests/api/card.test.ts`:
  - tier 2: a draft saved and read back with totals; four cards the rules
    refuse (gap, points, a round after the stoppage, winner), each `400`
    with that rule and nothing saved; bad shapes and a missing bout; the
    judges.
  - tier 3: the SPEC stoppage example (KO in 2 with a knockdown: round 2
    at 0 / −1, totals 10–8) stored and read back. The snapshot is taken
    at the first save and unchanged by a fighter edit, a later save and
    the finalise. Its TBRB rank is from the last list on or before the
    fight. The record moves once, and saving the same result again moves
    nothing. An edit (UD A → KO B) reverses and re-applies, and going back
    to draft takes the result off. A trigger failing the record step
    leaves card, snapshot and records untouched. A reverse that a hand
    correction already removed is `409`. PATCH `scheduled_rounds` must
    fit the card. A replaced fighter's snapshot is retaken.
- `tests/helpers/api.ts`: `finaliseByHand` is gone. `finalise` PUTs an
  unscored card (valid with any result, D20) over HTTP, so the merge and
  delete tests now finalise the way the app does.
- Also in `card.test.ts`: finalising without a result is `400` (rule
  `finalise`) and nothing moves. The fighter-replaced test now moves
  Fury's record before the next save. An imported-style finalised bout
  (set up through the db modules) is snapshotted as before its result and
  not counted twice.
- Checks that the tests can fail, each made by breaking the code, running
  `card.test.ts`, then putting the code back. Retaking the snapshot on every
  save failed the snapshot test. Retaking side B along with A failed the
  fighter-replaced test. Not taking an import's own result off failed the
  import test.

Left for the imports: `readCard` fills a missing side's round row with 0.
PUT always writes both sides, but an importer that wrote one side only
would get a card that reads `x–0` and fails if PUT back. Tasks 10–11 must
write both sides.

Run by Claude on the Mac, Deno 2.9.8: `deno task test` 123/123, and
`deno task check`, `deno lint` and `deno fmt --check` clean.

Run by Claude against the standalone server (`deno serve` on port 8897,
`$BOXING_DB` in its scratchpad), 2026-11-05, Usyk (21-0, 14 KOs) v Dubois
(21-2, 20 KOs), all over HTTP:
- A draft of five rounds, with Usyk knocked down in round 5, answered
  totals 47–47 with the snapshot taken (Usyk 21-0).
- Finalised as KO 9 at 2:52: totals 77–74, Usyk 22-0 (15 KOs), Dubois
  21-3. The snapshot was unchanged.
- The same finalise sent again: 200, and the records did not move.
- A card with a round after a round-2 KO: `400` with the after-stoppage
  problem.

The last box, a real bout scored over HTTP end to end, is the run above,
made by Claude; Erez has not run it.

Recorded in `9069e67`.

2026-11-07. The last box is ticked on Claude's run, recorded in the section
above: Usyk v Dubois scored over HTTP against the standalone server, from
a draft to a KO 9 finalise, then sent again. Erez accepted that run as the
check, in his words "I believe your run is enough". He will check the
scorecard himself in the browser once the front end exists (tasks 06–07).

Recorded in `71e0d5d`.

### 06 · Front: shell and read-only pages

2026-11-07. The shell and the three read-only pages, with real URLs (new
D33, D34).

Where things are:
- `front/index.html`: the import map pinning lit-html 3.3.3 on esm.sh (and
  `lit-html/` for its directives), the header with the two links, and
  `<main id="app">`. One script, `/app.js`. Atrium injects its session
  script before `</head>`, which is there for it.
- `front/component.ts`: `Store<T>` (a value with listeners) and
  `Component<T>` (a store, `view()`, `set(patch)` re-renders, `load()` for
  the fetch, `mount`/`unmount`), with lit-html's `html`, `nothing`, `ref`
  and `createRef` re-exported so pages import one file. ~60 lines with the
  store.
- `front/router.ts`: `matchRoute(pattern, path)` (pure), `startRouter`
  (history API, a delegated click handler that turns a plain click on a
  same-origin link into a navigation, `popstate`), `navigate(path)`. A page
  whose `mount` throws leaves "Could not load this page: <the API's error>".
- `front/api.ts`: `api<T>(path)` over fetch, `ApiError` from the server's
  `{error}`, `references()` for the fighter, class and title maps (D34). The
  wire shapes are `import type` from `server/db/*.ts` and
  `server/api/card.ts` (`BoutView`, newly exported), erased by the bundle.
- `front/format.ts`: `fighterName` (v1's `First "Nick" Last`), `recordText`
  (`W-L-D (N KOs)`, `, N NC` after), `initialOf` (Álvarez under A),
  `dateText` (a calendar date, never shifted by the time zone), `titleText`
  (v1's: the kind only when it is not Active), `resultText` (`Usyk · KO 9
  (2:52)`, `D`, `NC 3`, `draft`). The code goes on the page (SPEC §5); the
  label from `server/rules/decisions.ts` is the cell's tooltip.
- `front/events-page.ts`: newest first, folded by year, newest year open.
  `front/event-page.ts`: the card; each bout with both fighters, the corner
  as a red or blue dot when recorded, the record on the night once a
  snapshot exists, class, rounds, each title with who brought it (or
  vacant), and the result. `front/fighters-page.ts`: filed by the initial,
  sorted with `Intl.Collator` so "de la Hoya" sits under D before Dubois,
  the current record beside each. `front/app.ts`: the route table, the
  not-found page, and the header link marked `aria-current`.
- `front/style.css`: custom properties, light theme, ~190 lines.
- `server/static.ts`: `/app.js` is bundled on request with `BOXING_DEV`
  set (sourcemap inline), else read from `front/dist/app.js`, else a 500
  that says to run the build. `bundleFront()` is shared with
  `scripts/build.ts`, which `deno task build` runs (minified). `deno.json`
  gains `"unstable": ["bundle"]`, the two lit-html imports, `BOXING_DEV=1`
  on the dev task, and `front/app.ts` + `scripts/build.ts` in `check`.
- `server/api/events.ts` and `fighters.ts`: both bout lists answer
  `boutView` per bout (D34), so the card page has titles and results in one
  request.
- SPEC Architecture (`front/`), Front end, the two API rows and the Stack
  table; SETUP's tasks, `BOXING_DEV`, deployment, and a note that
  `Deno.bundle` is behind an unstable flag with esbuild as D7's fallback.
- The fourth box says "on-request transpile"; what runs is a bundle on
  request (D33). The box's text is the brief and stays; this is the
  reading.

Tests:
- `tests/front/shell.test.ts`: `/app.js` in dev mode is the bundle (JS
  type, bare `lit-html` imports, no `.ts` imports left, the route table and
  the rules inside); `index.html` pins the same lit-html as `deno.json`;
  `matchRoute` on the routes and on paths that do not fit; the formatters;
  `resultText` for a decision, a stoppage, a draw, a no-contest, a draft.
- `tests/api/events.test.ts` and `fighters.test.ts`: each listed bout
  equals `GET /api/bouts/:id`, titles and card included.

Run by Claude on the Mac, Deno 2.9.8: `deno task test` 128/128;
`deno task check`, `deno lint`, `deno fmt --check` clean; `deno task build`
wrote `front/dist/app.js` (9 KB minified), removed again afterwards.

Run by Claude in the desktop app's browser pane against the standalone
server (port 8897, `BOXING_DEV=1`, `$BOXING_DB` in the scratchpad), seeded
over HTTP with three events in 2024–2025, five fighters, two heavyweight
belts, Usyk v Dubois finalised KO 9 (2:52) with both belts on the line,
and a draft Álvarez v de la Hoya: `/` listed 2025 open and 2024 folded, the
year toggled; the Wembley link opened `/events/1` with both bouts, the
records on the night (Usyk 23-0-0 before the fight, 24-0-0 on the fighters
page after it), the corners, "WBC World (Oleksandr Usyk)" and "IBF World
(Daniel "Dynamite" Dubois)", "Oleksandr Usyk · KO 9 (2:52)" and "draft";
`/fighters` filed Á under A after a fix, de la Hoya under D before Dubois;
back went to the card and then to the list; `/events/999` said "event not
found" and `/nowhere` showed the not-found page. Without `BOXING_DEV` a
second server served the built file byte for byte, and the 500 message
once it was removed. No console errors but the two expected 404s.

The independent reader (a read-only subagent over the diff and this
section) found two bugs, fixed before the commit: the header link was never
marked on `/` (a string that could not be empty), and an error page was
written with `textContent`, which left lit-html unable to render the next
page into the same root; it now renders through lit-html, and clicking
Fighters from `/events/999` was checked in the browser pane afterwards.
Also from the reader: `format.ts` no longer shadows TypeScript's `Record`
(it uses `FightRecord` from the rules), `titleText` treats only `Active`
as the plain kind, the snapshot record on the card page is a plain helper,
the bundle entry goes through `fileURLToPath` so a path with a space works,
and the router leaves `/api/` links and keeps a link's hash. Not covered by
a test: the non-dev branch of `/app.js` (the built file, or the 500); it was
checked by hand, above.

Left open: the last box. Erez has not run it; the Atrium mount is task 14
(D16), so "mounted" there means the session script injects into this
`index.html`, which is unchanged in shape from task 01's.

Recorded in `3dcb515`.

### 07 · Front: the scorecard page

2026-11-07. The scorecard page at `/bouts/:id` (new D35).

Where things are:
- `front/scorecard.ts`: the page's logic with no template, so the tests
  can state it. `readPoints` (0–10 as typed, and whether the entry is
  complete, so focus may move), `runningTotals` (through the rules'
  `roundTotal` and `boutTotal`, SPEC §2–3; a deduction in an emptied round
  still counts), `draftToSave` (all or nothing: every typed round from 1
  with no gaps, with the deductions, judges and result as loaded, when the
  rules accept it; only a new last round with one side empty is held back),
  `entriesOf` (a saved card back into the boxes), `beltsOf`, `rankOf` (from
  the snapshot only) and `isAssumed` (the importer's `reason assumed
  (import)` note, D24).
- `front/bout-page.ts`: the page. Header crumb to the event; title, class,
  rounds, and the result once finalised. Per side: corner colour as a bar
  over the column, name with nickname, `(c)` and the belts from
  `bout_title` where that side is holder, the record on the night and the
  TBRB rank once the snapshot exists. Per round: a points box, a deduction
  button (total deducted, `?` and an amber colour when a reason was
  assumed on import), and the round total; bout totals in the footer. The
  focused round is marked and the next one shaded, until focus leaves the
  card. A click in a box selects it, so typing replaces. Save draft button
  with a status line that says live whether the typed card can be saved
  and why not (in the error colour when it cannot). Saves go one at a time,
  and loading waits for them. Save on leaving by link (router `unmount`,
  in turn) and by reload or closing the tab (`pagehide`, a `keepalive`
  fetch at once). A `beforeunload` prompt appears only when the typed card
  cannot be saved, or a half-scored round would be lost. The page counts
  the rounds the server holds from the last card it sent, and is dirty
  only when its boxes differ from the stored card. The deduction dialog is a
  native `<dialog>` that lists the round's deductions and says the form is
  task 08's. A finalised bout is read-only (D35).
- `front/format.ts`: `rankText`, and `recordOnTheNight` moved here from the
  event page so both pages use it. `front/event-page.ts`: the result cell
  links to the scorecard (its text is the result, or "draft").
  `front/app.ts`: the route, and `/bouts/...` marks Events in the header.
  `front/style.css`: the scorecard's styles.
- `docs/SPEC.md`: `scorecard.ts` in the front-end file list, and the
  scorecard line says what D35 decided. `docs/DECISIONS.md`: D35.

Tests: `tests/front/scorecard.test.ts`, ten: points entry and when focus
may move; running totals with a deduction, empty boxes, and a deduction in
an emptied round; a draft sends every typed round and holds back only a new
half-scored one; against rounds 1–8 saved over the API, a typo in round 2,
a box cleared mid-card, the last stored round half cleared, a stored round
emptied and a gap each send nothing, while clearing the last two rounds
sends six; a round the page sent after loading counts as stored, so
half-clearing it sends nothing; a deduction left in a cleared round, or a stored UD on a partly
scored card, sends nothing and says why; a draft sent through the API and
read back gives the same boxes, deductions and totals, equal to the
server's; a draft keeps judges and a result; the importer's note is the
marker; belts, and the TBRB rank only from the first save took the
snapshot.

Run by Claude on the Mac, Deno 2.9.8: `deno task test` 138/138;
`deno task check`, `deno lint`, `deno fmt --check` clean.

Run by Claude in the desktop app's browser pane against the standalone
server (port 8897, `BOXING_DEV=1`, `$BOXING_DB` in the scratchpad), seeded
over HTTP with Usyk v Fury (12 rounds, red corner Usyk holding WBC and WBA
Super), a 4-round Fury v Usyk draft with an assumed-reason knockdown, and
a TBRB list from 2024-12-01 put in with `sqlite3` (Usyk champion, Fury #1).
The event page's "draft" link opened `/bouts/1`; the red and blue bars,
`(c)` and "WBC World · WBA Super World" showed under Usyk. Typing 10, 9, 10
down Usyk's column moved focus a round each time; 9, 10, 1 down Fury's
left the lone 1 in round 3 waiting and Enter moved on; totals read 29 and
20. Save draft with round 3 at 10–1 (the first version, before the
reader's fixes) saved rounds 1–2; that is the cut-back behaviour since
replaced, and the recheck after the fixes is below. A reload showed rounds 1–2,
the records on the night and "TBRB champion" / "TBRB #1". Round 3 typed
and left by the crumb link was on the server afterwards; round 4 typed and
left by loading `/fighters` was too. On bout 2 the round-2 deduction read
`−1?` in amber; its dialog listed "−1 knockdown (reason assumed (import))"
and closed. Finalised over HTTP (UD to Usyk), the page showed "Oleksandr
Usyk · UD 4 (3:00)", read-only boxes and no save button.

Found in the browser and fixed: the dialog was first rendered only when
asked for, and `showModal` ran from a `ref` callback before lit-html had
put it in the document (an `InvalidStateError` in the console); it is now
always in the page and opened from the click. Also seen once: the first
click from the event page to `/bouts/1` showed the URL change while the
screenshot still had the event page; the same click repeated twice later
rendered the scorecard, and the pane's screenshots lagged the DOM
elsewhere in this run, so it is recorded, not explained.

The independent reader (a read-only subagent over the diff and this
section) found that the first draft save cut the card back to the longest
prefix the rules accepted. A save replaces the stored card, so a 9–9 typed
while correcting round 2 deleted rounds 2–8 on the next save or on leaving.
The save is now all or nothing (D35 rewritten before this commit), with
the tests above. Also from the reader: saves could overtake one another,
and a quick leave-and-back could load the card before the leaving save
landed (saves are now in turn, and loading waits); listeners were added
after the load, so a page left while loading leaked them (now added at
mount); totals dropped a deduction whose round was emptied; a click in a
box left the caret after "10", so typing could not replace it; row marks
never cleared; the status line only spoke after Save was pressed. All
fixed. Rechecked in the browser pane after the fixes: clicking Fury's
round-2 box and typing 9 replaced the 10 and the line read "Cannot be
saved: round 2 must be 10–9, 9–10 or 10–10" in red. Leaving by the crumb
left the server's four rounds as they were. Round 5 typed, then the crumb
clicked and Back at once, showed round 5 on the returning page.

A second reader pass found the page still judged "stored" by the card it
had loaded. So a save in flight followed by a half-cleared round and a
leave, or a page back from the browser's cache, could still drop a round.
It also found that retyping a box's old value counted as a change. Both
are fixed (the stored count follows the cards sent and is restored if a
save fails; dirty is a comparison with the stored card), with a test for
the stale count and sharper deduction and rank tests. Rechecked in the
pane by script: rounds 1–5 stored, round 6 typed, Save pressed, then a
tick later round 6's B box cleared and the crumb clicked; the line read
"Cannot be saved: round 6 has one side empty" and the server kept round 6.

Two gaps are left, both on purpose. A reload or tab close while a button
save is in flight sends its keepalive at once, so in that narrow case the
two requests can land out of order. And the page only knows the bout as it
loaded it: if the same bout were finalised from another tab while this one
held typed changes, leaving would send a draft and the server would undo
the result and both records (SPEC §6). One user on one laptop makes that
unlikely. A server-side guard (a draft save refused on a finalised bout
unless asked) would belong with task 08's decision dialog. The prompt on
leaving covers reload and closing the tab, not in-app links, where a
half-scored new round is dropped without asking.

Not covered by a test: the template, focus movement in the DOM, the
leave-the-page saves and the dialog, all checked by hand above.

Left open: the last box. Erez has not scored a real fight on it.

Recorded in `b0b6630`.

### 08 · Front: forms

2026-11-07. Every form as a dialog over the page, the decision dialog
with the card's shape left to the rules, and the two guarded dialogs whose
APIs task 04 built (new D36, D37; their records are in
`tasks/guarded-bout-delete.md` and `tasks/merge-asks-before-records-move.md`).

Where things are:
- `front/dialog.ts`: `DialogForm`, a native `<dialog>` made on `open()`
  and removed on close, answering a promise with what the form made, or
  null on Cancel or Escape. `attempt()` runs a request with the form busy
  and shows a refusal in the form. `Confirm` is a question with one action.
  `front/api.ts`'s `ApiError` now carries the body, and its message lists
  zod's issues or the rules' problems, so a form says what to fix. `json()`
  makes a write.
- `front/entry.ts` (pure): `readWeight` and `weightText` (lbs, kg, and
  stone as "S L O"; stored in pounds, D36), `findFighters` (every word,
  any order, accents ignored, shortest name first), `winnersFor`,
  `roundAsked` and `readJudge`.
- `front/event-form.ts` (date defaulting to today, location),
  `front/fighter-form.ts` (names, nickname, colours, weight with unit,
  changing the unit keeps the weight, and the record, correctable on
  edit), `front/bout-form.ts` (each fighter by search, or "+ New fighter
  …" opening the fighter form over it with the typed name split into first
  and last; a finalised bout's fighters locked, D30; corner of A, class,
  rounds; titles of the bout's class with holder A/B/vacant, and "+ New
  title" saving a title for the class on the spot),
  `front/deduction-form.ts` (the round's deductions with remove, and add:
  points 1–10, reason, note; read-only when finalised),
  `front/decision-form.ts` (code with its label, the winners that code
  allows, kept when still allowed after a change; the round asked for a
  stoppage and prefilled from the last typed round, filled with the
  schedule for a distance decision, optional for NC; time; three judges).
- `server/rules/scoring.ts`: `shapeForResult` (§4), the card a result
  implies. `front/scorecard.ts`: `finalCard` (the rounds scored on both
  sides, shaped and checked by the rules) and `lastTyped`.
- `front/bout-page.ts`: the deduction button opens the deduction form;
  "End bout" opens the decision form, which finalises through `finalCard`
  in turn with the draft saves. A finalised bout shows "Change decision"
  and "Reopen as draft" (a `Confirm`; D32 takes the result off the
  records). The task-07 placeholder dialog is gone. The save queue moved to
  `front/card-saves.ts` and the side header to `front/side-head.ts`; the
  page is still ~440 lines, over the ~400 split rule, with the save logic,
  dialog openers and template kept together on purpose.
- `front/events-page.ts`: "New event", which opens the new event's card.
  `front/event-page.ts`: "edit" for the event, "Add bout", and "edit" and
  "delete" per bout (`front/bout-delete.ts`). `front/fighters-page.ts`:
  "New fighter", and "edit" and "merge…" per row (`front/merge-form.ts`).
  `front/style.css`: buttons and the dialogs.
- `server/api/bouts.ts` and `fighters.ts` export the delete and merge
  preview types; their behaviour is unchanged.
- `docs/SPEC.md`: the fighter's weight in pounds (D36), the forms, and how a
  finalised card is changed. `docs/DECISIONS.md`: D36, D37.

Tests:
- `tests/rules/scoring.test.ts`, six new tier-1 tests for
  `shapeForResult`:
  - a KO in round 3 makes round 3 0–0, keeps its knockdown and drops round
    4 with its deduction;
  - a TKO adds the 0–0 round when it was not typed;
  - a TD keeps its last round as scored;
  - a points decision, an NC over the distance and an unscored card are
    left alone, while an NC before the last round is stopped;
  - a gap before the stoppage stays, so `validateCard` refuses it;
  - a knockdown and a KO in round 1, with nothing else, is round 1 at 0–0.
- `tests/front/forms.test.ts`, ten:
  - weights in three units and back, kept to the hundredth shown;
  - fighter search;
  - winners and round per code, the winner kept across a code change, and
    judges;
  - End bout on a KO with round 3 half typed: shaped, accepted by the API,
    round 3 at 0 / −1 for B, records moved;
  - a UD on a half-scored card is refused with the reason;
  - reopen keeps the card and result, takes the count off both records; a
    round corrected while reopened is finalised again;
  - a round-1 KO after a knockdown with nothing typed: the dialog offers
    round 1, the card is round 1 at 0–0, and it can be reopened;
  - End bout drops nothing typed: one column only, points after the end,
    and a deduction after the end are each refused, while the stoppage
    round may be half typed;
  - the same finalised card saved twice moves the records once;
  - a title of another class is caught, and a fighter edit sends only
    what changed.

Run by Claude on the Mac, Deno 2.9.8: `deno task test` 154/154;
`deno task check`, `deno lint`, `deno fmt --check` clean.

Run by Claude in the desktop app's browser pane, standalone (port 8898,
`BOXING_DEV=1`, a new empty `$BOXING_DB` in the scratchpad):
- "New event" with Enter made Kingdom Arena, Riyadh, and opened its card.
- "Add bout": typing "Oleksandr Usyk" offered "+ New fighter", whose form
  came prefilled with the name. Weight 226 lbs, 22-0-0 (14 KOs); saved, he
  came back chosen as A.
- Tyson Fury, with nickname and stone weight "20 1 0", was stored as 281
  lbs, unit st; his edit form later showed "20 1 0" again.
- "+ New title" with WBC made WBC World for heavyweight, set held by Usyk.
  The bout saved, and the card listed it with the belt and holder.
- On the scorecard: 10s and 9s for rounds 1–3, and one knockdown on Fury
  in round 3 through the deduction dialog (totals 30–26).
- End bout, KO, Usyk, round prefilled 3, time 2:01: the page showed "KO 3
  (2:01)". The server held rounds 1–2 as typed and round 3 at 0–0 with the
  knockdown; Usyk went to 23-0-0 (15 KOs), Fury to 34-1-1.
- "Change decision" to UD stayed open with "round 3 must be 10–9, 9–10 or
  10–10; a UD goes the distance: score all 12 rounds".
- "Reopen as draft" asked, then put both records back and the boxes
  editable. End bout finalised it again. That first reopen sent the card
  with its result, as it does now. The round-1 recheck below was run after
  the reader's fixes.
- The guarded delete and the merge, as their task files record.

Found in the pane and fixed before this commit:
- the dialogs' grid overflowed (inputs kept their intrinsic width);
- the record fieldset picked up the `.record` mono style by name;
- the chosen fighter's row crowded its "change" link;
- changing the decision type dropped a winner the new type still allows
  (KO for Usyk → UD asked "who won?");
- the delete's done table read "Now / Now" and offered Cancel.

The independent reader (a read-only subagent over the diff and these
records) found these, all fixed before this commit and set down in D37:
- A KO in round 1 after a knockdown could not be finalised. A card with
  only a deduction now counts as scored.
- End bout could save an empty card when one column was typed, or drop real
  rounds when the round it offered was wrong. It offered the last typed
  round and ignored deductions. Now it offers the last round with anything
  in it, and refuses rather than drops.
- A leaving save made during a finalise could have sent a draft over it
  and undone it. Draft saves are now held off while a finalise or reopen
  is under way, and checked again when their turn comes.
- The bout form kept another class's titles after a class change.
- A fighter or title made in a cancelled bout form was lost to the page,
  inviting a duplicate.
- Escape during a save hid the answer, and an open dialog outlived Back.
- A fighter edit from a stale list could write an old record back.
- Typed pounds were not kept to the shown hundredth.
- Change decision did not say that the records change.
- Some claims here were wrong, including the test count.

Trying one fix in the pane showed it was wrong. Reopening without the
result was refused by the server, since a KO's 0–0 round needs the KO. So
reopen keeps the result, as D32 had it, and there is a test for that case.

Rechecked in the pane after the fixes, on the same scratch database with a
fresh 10-round draft:
- A knockdown on Fury in round 1 and End bout as KO: the dialog offered
  round 1, and the card saved as round 1 at 0–0, Fury −1.
- "Change decision" showed its title and the warning about the records.
- "Reopen as draft" kept the KO and put both records back.
- The bout form with WBC World (heavyweight) on the line, switched to
  Lightweight, refused to save: "not a title of this class: WBC World".

Not rechecked in the pane: Escape while busy, Back with a dialog open, and
the hold on draft saves during a finalise. They are small and read in the
code, but not exercised.

Not covered by a test: the dialogs' templates and their open/close, the
bout form's search and titles, the page buttons, and the page's save queue
around a finalise (the tests drive `finalCard` and the API, not
`BoutPage`). The first three were checked by hand above.

Not built, and not asked by this task: reordering bouts on a card (a new
bout goes last), deleting an event from the page (the API has it, D23),
and editing a fighter from anywhere but `/fighters` (the fighter card is
task 09).

Left open: the last box. Erez has not entered and scored a full event on
it.

Recorded in `17f14ff`.

### 09 · Design pass

2026-11-22. Task 09 closes on Erez's check in the browser. Its work was
done in the task files each box names, and is recorded there.

- **Design pass**: Erez's Claude Design pass landed in
  `docs/reference/design/`: ten artboards, the canvas index and the README
  of the look and its open choices (commit `bcb98e0`).
- **Fighter card**: [fighter-card](fighter-card.md) (D68–D75).
- **Restyles**, each without behaviour change and with the tier tests
  untouched:
  - [restyle-scorecard](restyle-scorecard.md) (D76–D82);
  - [restyle-events](restyle-events.md) (D83–D87);
  - [restyle-event-card](restyle-event-card.md) (D88–D92);
  - [restyle-fighters](restyle-fighters.md) (D93–D96);
  - [restyle-dialogs](restyle-dialogs.md) (D103–D105).
- **Around them**, asked for while checking the pages:
  - the brand: [brand-icons](brand-icons.md), [header-logo](header-logo.md),
    [header-to-design](header-to-design.md), [sticky-header](sticky-header.md);
  - the scorecard in use: [short-save-line](short-save-line.md),
    [stoppage-round](stoppage-round.md), [arrow-keys](arrow-keys.md),
    [marquee-before-save](marquee-before-save.md),
    [kd-in-round-under-way](kd-in-round-under-way.md).
- **Left open**, each an open choice in `docs/reference/design/README.md`
  or a decision of the task that left it: the events list's main event and
  bout counts (D83), the fighters Find box and letter rail (D93), and blind
  scoring (D82). The place's split into venue and city is
  [venues](venues.md) (D117), next.

Verified 2026-11-22 by Erez in the browser, over a day of use: "The design
looks very good, close and move to the venues". No code changes with this
record.

Recorded in `9600dd4`.

### 10 · Import: v1 databases

2026-11-22. The v1 importer, run by `deno task import-v1`. Erez's box, the run against the real dumps into a fresh database (D124) and the reading of the rejects list, is still open.

- `server/import/v1.ts`: `importV1(db, dumps, now)` writes one batch in one transaction. For each row of v1's `bout_detail`, in fight order, it finds or makes the venue, event, the two fighters and the titles, writes the bout with its snapshot, card, result and judges, and counts it written; a bout already here (same day, same two fighters, either way round) is counted as already here and left alone. Each bout runs inside a savepoint, so one that is refused, by the importer or by the database, goes on the rejects list (`import_reject`, and the report) and takes back whatever it had begun. `parseTsv` reads `mysql --batch` output. Fighters with one name are folded onto the row with the latest bout (D133), and the report names each fold. Records follow D137 (below).
- `server/import/v1-card.ts` (pure): a v1 document read as a card per D125 and D126, then passed through `validateCard`, the rules `PUT /card` applies. It also strips the leading zero from a time typed "01:10", which the rules read as m:ss.
- `server/import/place.ts` (pure): a location read as a venue, with a US state naming the USA whatever its case (D129). It takes the separators as an argument, for the sheet's full stops in task 11.
- `scripts/import-v1.ts` and the `import-v1` task in `deno.json`; the script is added to `deno task check`.
- Lookups added to the database modules, for the import to find what is already there: `findVenue`, `findEvent`, `findFighterByName`, `findTitle`, `findBoutOnDay`.
- `server/migrations/009-no-snapshot.sql` adds `bout.no_snapshot`; `markNoSnapshot` in `server/db/bout.ts` sets it, and the import does so for a bout with a card and no snapshot. `server/api/card.ts` takes no snapshot of a marked bout, at any save (D138); `snapshotOf` loses its "result off" argument. SPEC Scoring §7 and the data model say so.
- Titles follow migration 003 (D42): a v1 title's class is taken as v1 has it, and two v1 rows of one belt on a bout are one line, the row that is not "Vacant" deciding the holder.
- Three decisions made by the work: D137, which replaces D132's record rule, wrong for fighters with more than one bout; D138; and D139, the refusal of a fighter whose row cannot hold the result v1 counted.
- `docs/IMPORT.md`: how to run it, where the code is, the keys a second run finds things by, and the record rule. `docs/SPEC.md`: §7.
- Tests: `tests/import/v1.test.ts` (a document as a card; and, from the fixture dump of seven bouts in `tests/fixtures/v1/`, what a batch leaves: bouts, cards, places, titles and holders, fighters and their records, three rejects that do not lose the batch, a second run that writes nothing, and a third that brings in a bout fixed in the dump), `tests/import/place.test.ts`, `tests/api/card.test.ts`, whose test of the old §7 rule now states D138 through final, draft and final saves, and `tests/db/migrate.test.ts` (migration 009; the migration 008 test now stops at version 8).

Verified 2026-11-22 by Claude: `deno task test` 255 passed, 0 failed; `deno task check` and `deno lint server front scripts tests` clean. Run against the real dumps into a fresh database in the scratchpad, never `data/boxing.db`: 173 bouts read, 154 written, 19 rejected; 288 fighters, 35 events, 31 venues, 84 titles, 105 title lines of which 90 have no holder recorded, 35 bouts without a snapshot, 34 of them marked `no_snapshot` and the other the one unscored bout (175, no document); `PRAGMA foreign_key_check` empty; a second run wrote 0, found 154 already here and rejected the same 19. The 19: three technical decisions (17, 25, 83); six decisions with fewer rounds than scheduled (49, 87, 158, 159, 168, 170); two stoppages with rounds missing (98, 99); a TKO with no round (141); two times that are not m:ss ("3:09" on 104, "3" on 160); two cards with a round the rules refuse (142, 165); and the three bouts at "Utilita Arena Newcastle, England" (136, 137, 138). Not seen by the importer, because they split into three parts: "Videotron Centre, Québec City, Québec" arrives with Québec as its country, and "Guadalajara, Jalisco, Mexico" with Guadalajara as the venue and Jalisco as the city.

The review below was answered before the commit, and the import was run again on a fresh scratch database after the fixes, with the same counts.

Recorded in `2301180`.

### 11 · Import: the Numbers sheet

2026-11-23. The Numbers sheet's import is built: `deno task import-sheet` reads `data/import/sheet.csv` and `data/import/sheet-colours.csv`, both written by `scripts/sheet-export.jxa.js` from a copy of the Numbers file, and writes one batch.

- **Readers**, pure, one per kind of cell: `server/import/sheet-rows.ts` (the CSV, the bouts, the date cell), `sheet-fighter.ts` (name, record, weight), `sheet-category.ts` with the belt table in `sheet-belts.ts` (class, contracted weight, title line), `sheet-card.ts` (rounds, deductions from the colours, stoppage, decision, judges, winner). The card passes `validateCard` or the bout is rejected with the rules' own message.
- **Writer**: `server/import/sheet.ts`. What the two imports share (the batch with a savepoint per bout, the event at a place, writing a card) moved from `v1.ts` to `server/import/batch.ts`; v1's tests pass unchanged.
- **Database**: `findFighterByFullName` and `unmarkNoSnapshot`. No migration.
- **Docs**: IMPORT.md's Source A is rewritten from the export as measured (it had the stoppage cells and the winner wrong, and did not know about the 240 undated bouts, the older fights, or the names' brackets); SPEC §7 and the `bout` row for the snapshot the sheet supplies; BOXING-CLEVER-V1.md and IMPORT.md on the overlap, which is one card, not three events.
- **Tests**: `tests/import/sheet.test.ts`, 22 tests, tier 1 for each reader and tier 3 over `tests/fixtures/sheet` (eleven bouts and a stray row: 7 written, 5 rejected), the records, a second run, a corrected row coming in on a third, and a v1 bout getting its snapshot. `deno task test`: 277 passed. `deno task check`, lint and format: clean.

Run by Claude against the real export on a copy of the database as v1's import left it (never `data/boxing.db`): 1,105 bouts read, 741 written, 4 already there (3 given their record on the night), 360 rejected; a second run wrote none. 240 of the rejects are the first 240 bouts of the sheet, which stand under no date; the other 120 are listed by reason in IMPORT.md. The copy then held 1,288 fighters, 235 events, 173 venues and 274 titles, and the foreign-key check was empty. The export script was run for real and its two files are identical to the ones measured.

Before commit, a cold reader found eight things (`## Review` below). All are fixed in this change, with tests, and the fixes were not read again by it. The run against the real export was repeated after them, with the same counts.

Not done, and Erez's: the run into the real database and the rejects (the last acceptance box); the belt table's right-hand side; dates for the 240 undated bouts, which only the sheet can give.

Recorded in `b8783ff`.

### 12 · TBRB: current rankings

2026-11-28. The parser. `server/tbrb/parse.ts` exports `parseRankings(html)`, pure, returning one `{heading, lbs, rows: [{rank, name}]}` per class in page order, or `[]` for a page with no class headings and no tables; anything else it does not understand throws. Its rules are the decisions above: a class by its limit in pounds, all or nothing, regular expressions rather than a DOM parser, and the board's seventeen classes each under its own heading, ranked 1, 2, 3 …, with the board's "OPEN (…)" read as a vacant title and entities decoded once. The two reviews' items were fixed in this commit before it was made, all but the PLAN line (decision above). The fixes for the second review's items were checked by the tests named in it, not read again by a third reader. `tests/fixtures/tbrb/tbrb-2026-11-28.html` is tbrb.org/mens-rankings as fetched that day (seventeen classes, each ranked 1–10 under a crowned row: a champion in seven, "OPEN (…)", vacant, in ten), left out of `deno fmt` in `deno.json`. `tests/tbrb/parse.test.ts` reads it, reads it changed in one place (a heading written another way, a class removed), and reads small seventeen-class pages built in the test for each other case. `docs/TBRB.md` names the module `parse.ts` (it said `scrape.ts`), says the fetch is the daily script's, gives the fixture's folder and states the rules. Nothing stores a list yet: the daily script, the API, the linking page and the timer are the rest of this step, and PLAN.md shows the step done meanwhile (decision above). Verified by `deno task test` (302 passed), `deno task check`, `deno fmt --check` and `deno lint`; nothing here runs in the browser.

Recorded in `88bee27`.

2026-11-28. The daily run. `scripts/tbrb-daily.ts` fetches tbrb.org/mens-rankings (or `--url`, a saved page as `file:///…`), parses it and hands the lists to `storeChangedLists` in `server/tbrb/store.ts`, under today's date or `--date`; it prints one line to say what it stored and exits 0, or says why it failed and exits 1 with nothing stored: an answer that is not 200, a page the parser throws on, a page with no lists, a run that could not finish. The store's rules are the first decision above; names link by exact alias only (D14). `server/db/tbrb-snapshot.ts` gains `latestTbrbDate` and `deleteTbrbSnapshot`. `scripts/tbrb-daily.plist` is the launchd job (second decision above); `docs/SETUP.md` says how to install, run, and remove it, and `docs/TBRB.md` states the store's rules and what a missed day costs. `deno task check` now checks the script, and `deno task tbrb-daily -- --date …` works: the script drops the `--` that `deno task` hands it. `tests/tbrb/store.test.ts` covers a first run, the next day's run of the same page, one class changed, a title vacated and filled, a same-day change, a same-day change back, a date before a stored list, linking by alias and not by name, and a failed run storing nothing. The review's items were fixed in this commit before it was made. `tests/tbrb/daily.test.ts` runs the script on the saved page, a maintenance page (`tests/fixtures/tbrb/maintenance.html`) and a missing file, and with a `--`. Verified by `deno task test` (316 passed), `deno task check`, `deno fmt --check`, `deno lint` and `plutil -lint` on the plist. The script was also run against the live site into a copy of `data/boxing.db` in the scratchpad: 17 classes, 177 rows, 79 names linked by alias; a second run dated the next day stored nothing; a URL that answers 404 failed and stored nothing. `data/boxing.db` itself has no TBRB rows yet, and the launchd job is not installed: both are Erez's. Not done here, and still this step's: re-reading bouts' copied rank (the third decision above, with the linking), the API, the linking page. The fixes for the review's items were checked by the tests named in it, not read again by a second reader.

Recorded in `a74a33f`.

2026-11-28. Linking, hiding and the re-read, on the server; the page comes next. Migration 010 adds `tbrb_hidden_name` (D172), with `server/db/tbrb-hidden-name.ts`. `server/db/tbrb-snapshot.ts` gains `listUnlinkedNames`, `isUnlinkedTbrbName`, `linkTbrbName` and `latestTbrbLists`; `server/db/bout.ts` gains `listRankedBouts` and `setSideTbrbRank`. `server/tbrb/reread.ts` reads a bout's copied rank again for every snapshotted side of a classed bout, either one fighter's bouts or a class's from a date on (D171); `server/tbrb/store.ts` calls it for each class whose list was stored or restored, and the daily script's line says how many ranks changed. `server/tbrb/suggest.ts` is the suggestion rule (D173), pure. A merge re-reads the target's bouts (`server/api/fighters.ts`, D175). `server/api/tbrb.ts`, mounted at `/api/tbrb`, answers `GET /current`, `GET /fighters/:id`, `GET /names` with suggestions, `POST /names/link` and `PUT /names/hidden` (SPEC API, D174); `POST /snapshots` is task 13's and still answers 404. `docs/SPEC.md` gives the new table and the five routes, `docs/TBRB.md` the linking and the suggestions. `tests/tbrb/suggest.test.ts` covers spellings that match and men that do not; `tests/api/tbrb.test.ts` covers the listing, linking and what it re-reads, a later list re-reading only the bouts it governs, sides with no snapshot and contracted weights untouched, the refusals, hiding and unhiding, the current lists, and a merge with and without the duplicate's TBRB rows; `tests/db/migrate.test.ts` knows the new table, and its migration-009 test now migrates only up to 009. Verified by `deno task test` (331 passed), `deno task check`, `deno fmt --check` and `deno lint`. The suggestions were also run over the unlinked names of a copy of `data/boxing.db` in the scratchpad: 33 of 98 get one, 18 exact, and the close ones are the same men spelled another way but one ("Amari Jones" for "Omari Jones", likely two men, which a click declines). The run also showed fighters entered twice under two spellings ("Oleksandr Usyk" and "Olexandr Usyk", "Christian Mbilli" and "Christian Mbili"), which the merge can join; that is Erez's. The review's items were fixed in this commit before it was made; the fixes were checked by the tests named, not read again by a second reader. Not in this commit: the linking page.

Recorded in `d1ea039`.

2026-11-28. The TBRB names page. `front/tbrb-page.ts` is `/tbrb` (`front/app.ts`), linked as "TBRB" in the header (`front/index.html`); its look is at the end of `front/style.css` under `.tbrb-page`, which also takes the design tokens. It reads `GET /api/tbrb/names`, the fighters and the classes, and lists the names to link (those with a suggestion first) and, folded, the hidden ones; each row says where the name last stood, offers a button per suggested fighter with their record, "Another fighter…" (a search through `findFighters` from `front/entry.ts`) and "Not mine" or "Show again"; after each link or hide it says what it did, moves the focus to that message (a live region always in the page, emptied while a write runs) and reads the list again; if the list cannot be read again it says so and changes the list as the write did (`afterLink`, `afterHide`). The picker's search box takes the focus through `ref()` as it opens, and its button carries `aria-expanded`. `server/api/tbrb.ts` exports the wire types `TbrbName` and `LinkDone`, which `front/api.ts` re-exports. `docs/SPEC.md` lists the page, `docs/TBRB.md` names it. `tests/front/tbrb.test.ts` covers the order, the filter, the standing line, the head's count, what a link says, and the list as a write left it; the template is not tested (SPEC Testing). Verified by `deno task test` (337 passed), `deno task check`, `deno fmt --check`, `deno lint` and `deno task build`. On a copy of `data/boxing.db` served on another port: `/tbrb` and `/app.js` answer 200 and the header carries the link; `GET /api/tbrb/names` gave 98 names, 33 with suggestions; linking "Dmitry Bivol" to the fighter suggested made his standing light-heavyweight champion. The page itself has not been looked at in a browser: that, and seeing the ranks on the scorecard and the fighter card, are Erez's (the last acceptance box, and the one before the timer box), as are the review's focus and screen-reader lines above.

The review's items were fixed in this commit before it was made; the fixes were checked by the tests named and on their code paths, not read again by a second reader.

Recorded in `6a62d08`.

2026-12-07. The daily run's systemd units for the server, for the timer box, met at step 14 (the 2026-11-28 decision on launchd until deploy). `scripts/tbrb-daily.timer` starts `scripts/tbrb-daily.service` every day at 12:00 server time and, `Persistent`, starts a run missed while the server was down as the user manager comes up at boot; the service runs `deno task tbrb-daily` in `~/dev/Boxing-Clever-gh` with `/usr/bin/deno`, its output in the journal, and a run that fails is tried again 5 minutes later, three times at most (the decisions above). `docs/SETUP.md`'s "TBRB daily scrape" says how to link, enable, inspect and run the units on the server, to put a different `deno` path in a drop-in, to reset a unit that hit its limit, and to install it in the same sitting as taking the laptop's job down, after the database is copied up; its Deployment section names the new reload. `scripts/deploy.sh` runs `systemctl --user daemon-reload` before restarting Atrium, so a pull that changes the linked units takes effect, and `tests/deploy.test.ts` expects it. `tests/tbrb/timer.test.ts` reads both units. The review above was answered in this commit. Verified by `deno task test` (406 passed, 0 failed), `deno task check` and `deno lint server front scripts tests` clean. Nothing has run on the server: the timer box stays open until Erez installs it there, where `systemctl --user list-timers tbrb-daily.timer` should show the next run at 12:00, and `systemctl --user start tbrb-daily.service` followed by `journalctl --user -u tbrb-daily` should show a line `tbrb-daily <date>: … stored, … unchanged`. The last box, the timer seen to run and capture a change, stays his.

Recorded in `e00249b`.

2026-12-08. Task 12's open review lines settled, in this file only. The names page's four focus lines are ticked on Erez's word that the page has been in use since ("that ship has sailed and reached its destination"); its two screen-reader lines are closed as dropped by the decision above, marked so, and never heard; the line on `docs/PLAN.md` is ticked, read from `docs/PLAN.md`, which shows step 12 as "recorded, 2 boxes open", not done: the compiler has shown a recorded step with open boxes so since the Unities upgrade (D193), not through any change here; the 2026-11-28 note under that item and D168 are left as written. The timer box and the last box stay open: Erez installs the timer on the server today. `docs/DECISIONS.md` and `docs/PLAN.md` are recompiled. No source changed; verified by `deno task record` and `deno task test`.

Recorded in `832c898`.

2026-12-08, on the server. The timer box is ticked on what Erez pasted from the Atrium server: `systemctl --user list-timers tbrb-daily.timer` shows `tbrb-daily.timer` next at Tue 2026-12-08 12:00:00 UTC, activating `tbrb-daily.service`, and `systemctl --user start tbrb-daily.service` logged `deno task tbrb-daily` and `tbrb-daily 2026-12-08: 8 stored, 9 unchanged, 0 bout ranks re-read`, then `Finished`. Lingering is not yet checked (`loginctl show-user $USER -p Linger`); without it the timer runs only while Erez is logged in. The last box stays open, all three of its parts: the timer itself has not run yet (first at 12:00 UTC), so no change has been captured by it, and no name has been linked; the run started by hand counts for none of them. The laptop's launchd job is to come down now (SETUP), so only the server stores lists. No source changed; `deno task record` recompiled the plan.

Recorded in `7ed5a8c`.

### 13 · TBRB: history tool

2026-12-01. The history tool on the server; the page to paste and submit, the back-fill script and Erez's verification come next. `POST /api/tbrb/snapshots/preview` and `POST /api/tbrb/snapshots` (`server/api/tbrb.ts`) take `{date, html}` or `{date, url}`, fetch an address through `server/tbrb/fetch.ts` (now the daily script's fetch too), read the page with the daily run's parser, and file it through `fileLists` / `previewFileLists` in `server/tbrb/store.ts`. Both they and the daily run's `storeChangedLists` now go through one per-class rule, `storeClass`, whose daily behaviour is unchanged (its tests pass as they were) and which, for a list filed in the past, drops the class's next list when it is now a copy (D182). The preview is the filing inside a transaction that is always rolled back (`rehearse`, `server/db/connection.ts`; D183), and answers the page it read so the page files that. A date after today, a bad body, a page the parser refuses or one with no lists is `400`; an address that does not answer 200 is `502` (D184, D185). `today()` moved from the daily script to `store.ts`. The daily run's fetch is now `fetch.ts`'s, so it waits two minutes instead of 60 s and sends `boxing-clever-tbrb` instead of `boxing-clever-tbrb-daily` (D184); how it stores is unchanged. The parser accepts ties as the board writes them, "5, 5, 7" (D181); `listTbrbSnapshot` and `latestTbrbLists` order tied names by row id, the page's order, and `nextTbrbDate` is new in `server/db/tbrb-snapshot.ts`. Two archive.org captures are saved in `tests/fixtures/tbrb/`: 2024-06-14 as archive.org shows it, toolbar and all, which parses as the live page does, and 2023-01-24, whose cruiserweight tie now passes and whose misprinted 140 lb list is refused. `tests/tbrb/parse.test.ts` covers ties and the two captures; `tests/tbrb/store.test.ts` covers filing before the latest list, a filed list that repeats the one before, a later copy dropped, a same-date list replaced or matched, the preview leaving nothing stored and filing doing what it said, the rows' links, a failed filing, and a tied list read back the same; `tests/api/tbrb.test.ts` covers preview then file of a pasted page, a past page giving a bout fought after it both ranks (and one filed after the fight giving none), an address fetched (the test's fetch answers from a table), and each refusal. SPEC's API table gives the two routes; TBRB.md gives the captures, the tie, the filing rule and the board's text archive, which is a task of its own now (`tasks/tbrb-text-archive.md`, D186). The first acceptance box is ticked. As with step 12 (D168), PLAN.md shows step 13 done from this record while four boxes are open.

Verified by `deno task test` (356 passed), `deno task check` and `deno fmt --check`; `deno lint` reports one problem, an unused `Side` in `server/rules/records.ts`, which this commit does not touch. On a copy of `data/boxing.db` in the scratchpad, through the app: the preview of `https://web.archive.org/web/20240614112236/https://tbrb.org/rankings` by address answered in 1.3 s with seventeen lists to store, 127 of 180 names linked by alias and 85 bout sides re-read, and stored nothing; filing the HTML it answered stored them and re-read 85 sides (Riakporhe 2 and Billam-Smith 1 on 2024-06-15, for one). Eight other captures from 2023 to 2026 were run through the parser: seven parse, the eighth is the misprint above. Nothing here runs in the browser, and `data/boxing.db` itself has no filed list.

Recorded in `eaae69a`.

2026-12-01. The history tool's page. `front/tbrb-history-page.ts` is `/tbrb/history` (`front/app.ts`), linked as "File a past list" from the head of the TBRB names page (`front/tbrb-page.ts`); its look is at the end of `front/style.css` under `.tbrb-history`, on top of the names page's `.tbrb-page`. It takes an address or pasted HTML and a date, which an archive.org address fills in until one is typed (`captureDate`), calls `POST /api/tbrb/snapshots/preview`, and shows a sentence for the whole (`previewText`) and a folded row per class saying what filing does to it and who holds the title (`classText`), with its rows and the fighter each name links to; "File these lists" sends the preview's own HTML and date to `POST /api/tbrb/snapshots` and says what it did (`filedText`), focusing that message as the names page does; after a read the preview's heading takes the focus. The form is locked while a read or a filing runs and "archive.org can take a minute" shows during a read of an address; changing the address, the page, the date or the choice between them, or "Not this one", drops the preview; an error stays on screen until the next read or filing. The date rule is `dateFromAddress` (D187). `front/api.ts` re-exports the wire types `FilePreview` and `FileReport`. SPEC's front-end list gives the page and TBRB.md names it. `tests/front/tbrb-history.test.ts` covers the capture's date, the date rule, each class's line, the preview's sentence, a page that would change nothing, and what filing did; the template is not tested (SPEC Testing). The second acceptance box is ticked. Verified by `deno task test` (362 passed), `deno task check`, `deno fmt --check` and `deno task build`; through the app on a copy of `data/boxing.db`, `/tbrb/history` answers the front page and `/app.js` carries the new page. The page has not been looked at in a browser; that, and filing three captures across the gap, are Erez's (the fourth and fifth boxes). The back-fill script, the third box, is next.

Recorded in `e9013a2`.

2026-12-01. Erez's verification, and the log of filings. Erez filed three archive.org captures through `/tbrb/history` on `data/boxing.db`, dated 2023-07-18, 2024-04-11 and 2025-04-04, each storing all seventeen classes, and reported: "Works like a charm, added those three, and I got Inoue as unranked in his title match and later as can be seen, champion", with a screenshot of a later Inoue scorecard reading "TBRB champion" against "TBRB #8". Those ranks were read in by the re-read every filing does (D171), not by the back-fill script, which is still to come. That checks the fourth and fifth boxes here and, as D180 had it, step 12's box for the rank on the scorecard header, ticked in `tasks/12-tbrb-current.md`. Then the log (D188): migration 011 adds `tbrb_filing`, with `server/db/tbrb-filing.ts`; `fileLists` in `server/tbrb/store.ts` takes the address and logs each filing in its transaction; `server/api/tbrb.ts` accepts `source` beside `html`, on the preview too, where it is checked as an address and otherwise not used, and answers `GET /filings`, and exports `TbrbFiling`, which `front/api.ts` re-exports. `front/tbrb-history-page.ts` remembers the address a preview was read from and sends it with the filing, reads the filings apart from the fighters and classes when the page opens, so a failed read leaves the form working and the list saying why, and again after a filing (saying so if that read fails), and lists them under "Filed" by month from January 2023, or from an earlier filing's month, under a heading counting the months filed of those shown (`filingMonths`, `filedHeading`, `monthText`, `filingText`), each with a link to its source; its look is at the end of `front/style.css`. SPEC gives the table, the route, `source` and the list; TBRB.md the log. `tests/tbrb/store.test.ts` covers a filing logged with what it did, one that stored nothing, a preview and the daily run not logged, and a failed filing not logged; `tests/api/tbrb.test.ts` the address from `url` and from `source`, a bad `source` refused on both routes, a preview with a `source` not logged, `source` beside `url` refused, and the listing's order; `tests/front/tbrb-history.test.ts` the months, the heading and each filing's line; `tests/db/migrate.test.ts` knows the table. Verified by `deno task test` (368 passed), `deno task check`, `deno fmt --check` and `deno task build`. On a copy of `data/boxing.db`, migration 011 applied, and filing the 2024-06-14 capture stored nothing (the lists of 2024-04-11 still stood) and was listed by `GET /api/tbrb/filings` with its address. `data/boxing.db` takes the migration when the chamber next starts; Erez's three filings are not in the log until filed again. The list has not been looked at in a browser. Left in this step: the back-fill script, the third box.

Recorded in `516076e`.

2026-12-01. The back-fill script, the third box. `rereadEveryRank` in `server/tbrb/reread.ts` runs `rereadRanks` over every weight class from the first date on; `scripts/tbrb-reread.ts` runs it on `BOXING_DB` or `data/boxing.db`: after migrating the database, in a transaction; or, with `--dry-run`, rolled back, and only on a database with no migration pending (`pendingMigrations`, new in `server/db/migrate.ts`), so the dry run writes nothing (D189). A path with no database at it is refused either way rather than created. It prints how many bout ranks changed or would; any failure exits 1 saying no rank changed, and naming any migration the run had applied before it failed. `deno.json` gains the task `tbrb-reread` and checks the script. TBRB.md says what it does and why it should find nothing. `tests/api/tbrb.test.ts` stores rows with no re-read after them and checks the back-fill gives both sides their rank, leaves an unsaved bout alone, and finds nothing the second time; `tests/tbrb/reread-script.test.ts` runs the script on database files that `tests/helpers/reread-db.ts` makes and reads in a `deno eval` of their own (the test may not write): a dry run counting a rank left behind and leaving it, the run storing it, both then finding nothing; a dry run refusing a database a migration behind and leaving its versions, the run migrating it; a missing path refused with no file made; a fresh in-memory database run and refused a dry run; an unknown argument exiting 1. Verified by `deno task test` (374 passed), `deno task check` and `deno fmt --check`. Run on a copy of `data/boxing.db`: the dry run and the run each said 0 bout ranks changed, and a path with no file was refused with none made; 142 bouts there hold a rank. Every acceptance box of step 13 is now ticked.

Recorded in `1c3b045`.

### 14 · Deploy

2026-12-07. The deploy script, the acceptance's second box. `scripts/deploy.sh` goes to its own checkout and runs `git pull --ff-only`, `deno task migrate`, `deno task build` and `systemctl --user restart atrium`, printing a line before each, and stops at the first that fails; five seconds after the restart it asks systemd whether Atrium is still running and fails, naming the journal, if not; it prints `== deployed` only when all of that held (the decisions above). Its comment, and `docs/SETUP.md`'s Deployment section, say what a failed step leaves behind, since the chamber reads its front end from disk on every request. SETUP's task list says why the tests may run `sh`. `tests/deploy.test.ts`, through `tests/helpers/deploy-sandbox.sh`: a deploy that succeeds pulls origin's new commit, calls migrate, build, restart and the running check in that order, in the server checkout, run from another directory, and says it deployed; a server that cannot fast-forward is left where it was with nothing called; a failed migration stops before the build, a failed build before the restart; a failed restart fails the deploy; Atrium not running after the restart fails the deploy and says so. `deno.json`'s `test` task allows `sh`. Verified by `deno task test` (404 passed, 0 failed), `deno task check` and `deno lint server front scripts tests` clean; `deno fmt --check` reports only `tests/unities-config.test.ts`, unformatted before this change. The box stays open: running the script on the Atrium server is Erez's, and should end with `== deployed` and the chamber serving the new build behind the login. The other boxes are untouched.

Recorded in `8751ada`.

2026-12-08. The server's checkout folder, before the first deploy (decision above). `scripts/tbrb-daily.service`'s `WorkingDirectory` is `%h/dev/Boxing-Clever`, and `tests/tbrb/timer.test.ts` expects it. `docs/SETUP.md` names the folder in its list of machines, and its server commands use it: the `scp` of the database, the `ln -s` into Atrium's `chambers/` and the `systemctl --user link` of the units. The launchd plist (`/Users/erez/dev/boxing-clever-gh`) and SETUP's Mac line (`~/dev/Boxing-Clever-gh`) keep the Mac's folder, one folder on its case-insensitive disk. SETUP's server line also says that folder there is v2 and v1's clone is the Mac's, and has the server checked for an existing `~/dev/Boxing-Clever` before the first clone (the second decision above, from the design reader). `scripts/deploy.sh` needed nothing, as it goes to its own checkout wherever that is. Task 12's decision and record, which name the old folder, are left as written. Verified by `deno task test`, `deno task check` and `deno lint server front scripts tests`. No box changes: the server is still Erez's to set up, now in `~/dev/Boxing-Clever`.

Recorded in `d43bae3`.

2026-12-08, later. The server's folders, again (the three decisions above): Atrium is `~/Atrium` and this repo `~/Boxing-Clever` on the server, in the home folder, not `dev/`. `scripts/tbrb-daily.service`'s `WorkingDirectory` is `%h/Boxing-Clever`, and `tests/tbrb/timer.test.ts` expects it. `docs/SETUP.md`: the server's line in the list of machines names both folders and says v1 was only on the Mac, in place of the check for a v1 tree; the toolchain table gives Atrium's folder on each machine; the database section clones the repo to `~/Boxing-Clever` first, which SETUP never said, then makes `Boxing-Clever/data` (without `-p`) and copies into it (review above); the symlink is `ln -s ~/Boxing-Clever ~/Atrium/chambers/boxing`; the TBRB section's `systemctl --user link` and the service's folder use `~/Boxing-Clever`. `scripts/deploy.sh`'s comment says Atrium is `~/Atrium` on the server; its code is unchanged, as it goes to its own checkout. The Mac's lines and the launchd plist are unchanged. Verified by `deno task test`, `deno task check` and `deno lint server front scripts tests`. No box changes.

Recorded in `ae1e5a7`.

2026-12-08, last. Atrium's chamber folder on the server (decision above). `docs/SETUP.md`'s "Mounting in Atrium": the symlink is `ln -s ~/Boxing-Clever ~/Atrium/core/chambers/boxing`, the `chambers.json` entry `"/core/chambers/boxing/"`, with why the path must match (Atrium imports `mod.ts` from it at startup), the import map's entries named (`hono`, `zod`; not `lit-html`), and the symlink showing as untracked in Atrium's `git status`. `docs/SPEC.md`'s deployment line says `core/chambers/` on the server. Docs only: no script, test or code changes. Verified by `deno task record` and `deno task test`. No box changes.

Recorded in `45c1a3b`.

2026-12-08, after the first deploy. The deploy stopped at `== restart Atrium` with "Unit atrium.service not found": Atrium is a system service on the server (decision above). `scripts/deploy.sh` restarts it with `sudo systemctl restart atrium` and checks it with `systemctl is-active --quiet atrium`, naming `journalctl -u atrium` if it is down; `systemctl --user daemon-reload` for the TBRB units is unchanged, and so is the rest of the script. `tests/helpers/deploy-sandbox.sh` adds a `sudo` stand-in that logs its line and runs it, and its `systemctl` stand-in reads the command from the first argument now there is no `--user`; `tests/deploy.test.ts` expects the restart through sudo and the system-level check, with the same six cases and two more (decision above): run as root, the deploy refuses before anything, and sudo refusing the password stops it before the pull, as the script now runs `sudo -v` first. `scripts/tbrb-daily.service`'s comment no longer says Atrium is a user unit (review above). `docs/SETUP.md`'s Deployment section says what the restart runs, to run the deploy as yourself and why, that it refuses root and asks for the password before the pull, and the journal to read; its TBRB section no longer says lingering is set because of Atrium, says how to check and turn it on, and that Atrium's unit must run as Erez since both write the database. Verified by `deno task test`, `deno task check` and `deno lint server front scripts tests`. The deploy box stays open: run `~/Boxing-Clever/scripts/deploy.sh` again after pulling this; it should ask for your password before the pull and end with `== deployed`.

Recorded in `8bbcccf`.

2026-12-08, the first mounted run. Mounted, the chamber answered every API call with "internal error": run inside Atrium on the server, the error was `unable to open database file: /home/erez/Atrium/core/chambers/boxing/data/boxing.db`, a file that is there, owned by Erez. Deno's `node:sqlite` refuses a path with a symlink in it, and Atrium reaches the chamber through one (decision above). `server/db/connection.ts`'s `openDatabase` opens the file by its real path, a link to the file resolved too, and a file not made yet by its folder's real path; `:memory:` as it is (review above). `tests/db/linked.test.ts`, through `tests/helpers/linked-db.ts` (a temp folder and a symlink to it, made by a `deno run` since the test may not write): a database opened through the link is written, and the row is in the file at the real path; a database not yet made, through the link, is made in the real folder; a link to the file itself opens the file it links to; a folder that does not exist still fails; by the real path it opens as before. The two linked-folder cases fail without the change and pass with it. `docs/SETUP.md`'s "Mounting in Atrium" says why. Verified by `deno task test`, `deno task check` and `deno lint server front scripts tests`. The mount box stays open: after the deploy, the chamber's pages should load their data behind the login.

Recorded in `40eb1c9`.

2026-12-08, two things the first mounted run showed (decisions above). `scripts/deploy.sh` notes `HEAD` before the pull and, if the pull changed the script, says so and runs the new one in its place, once, with `--rerun`, which does not pull again (review above); `tests/helpers/deploy-sandbox.sh` gains a `changed` case, where origin's new commit adds a line to the script before the migration, and `tests/deploy.test.ts` checks that the new script's line is said, it does not pull again, every step runs once, sudo is asked twice, and the deploy succeeds; and that an unchanged script is not run again. That case fails without the change. `server/api/app.ts`'s `createApp` takes a `log`, `console.error` by default, and calls it with an error that is not a schema refusal before answering 500 "internal error"; `tests/helpers/api.ts`'s `testApi` collects what is logged as `api.logged` and takes an optional database function, and `tests/helpers/reread-db.ts`, which builds an `Api` of its own, leaves the default, so an error there still reaches stderr; `tests/api/errors.test.ts`: a database that cannot be opened is a 500 "internal error" with the error logged, a second identical title is a 409 with nothing logged, and a request that succeeds logs nothing. The existing tests that provoke a 500 now log into `api.logged` and print nothing. `docs/SETUP.md`'s Deployment section says the deploy hands over to a changed script, and where an unexpected error is written. Verified by `deno task test`, `deno task check` and `deno lint server front scripts tests`. No box changes. On the server: the deploy that pulls this commit still runs the old copy, which has no hand-over, so it does not say it is running the new one; it runs the same steps. A later deploy whose pull changes `scripts/deploy.sh` should say `== the pull changed the deploy: running the new one`, then `== pulled by the deploy that handed over`, run every step once and end with `== deployed`; one whose pull leaves the script as it was asks for the password once and does not hand over. Any 500 should leave its error in `journalctl -u atrium`.

Recorded in `6889d23`.

2026-12-08, the deploy run. The second box is ticked on Erez's word, after running `scripts/deploy.sh` on the Atrium server at 6889d23: "deployed, pages load now". The mount box stays open until Erez has checked Atrium's session script in a page (in the source before `</head>`, and no console errors); the changelog and the scored fight are still to come. No source changed; `deno task record` recompiled the plan.

Recorded in `7ed5a8c`.

2026-12-08, the mount box. Ticked on what Erez showed from the browser on the deployed chamber: the pages load (with the 2026-12-08 fixes), Atrium's session script is in the page (`<script>(function(){var L='https://…/login'` … `atrium_expires` …), and the `atrium_expires` cookie is set and in the future, so the script runs rather than redirecting. The console shows two errors, both for `static.cloudflareinsights.com/beacon.min.js`: a cross-origin request that did not succeed and an integrity hash that did not match. The earlier record's bar was no console errors; these two still count as the session script injecting cleanly, as neither is the script's or the chamber's: the tag is in neither this repo, Atrium's code (read in its clone on the Mac) nor the chamber's `front/index.html`, so it was added between the server and the browser. That it is Cloudflare's Web Analytics beacon, injected by its proxy and blocked by the browser, is inferred from the URL, not shown. "Reachable behind the login" holds on Erez's check: opened in a private window, with no session, `https://boxing.<domain>/` redirected to Atrium's login page. The symlink (`core/chambers/boxing`), the `chambers.json` entry and the import map (`deno list` showed `npm:hono` and `npm:zod`) are what the chamber needs to load at all, which it does. Left: the changelog for 2.0.0 and a fight scored on the deployed chamber. No source changed; `deno task record` recompiled the plan.

Recorded in `210ebad`.

2026-12-08, the scored fight. The last verification box is ticked on Erez's word, in answer to it: "fight scored and finalised, compile the changelog". That the fight was scored on the deployed chamber is taken from the box he was answering; his message does not say where. Which fight, and what the scorecard holds, he did not say, and nothing here was read from the server's database. Left: `CHANGELOG.md` compiled for 2.0.0, in the release commit that follows this one. No source changed; `deno task record` recompiled the plan.

Recorded in `2ed0d58`.

### Answers to the open questions, 2026-11-03

2026-11-03. Every answer is now a decision or a doc line, and every
question it leaves open is a task file. Where a decision goes beyond what
Erez said, the entry says it was Claude's call.

- **D22** (supersedes D20 in part): `TD` and `T` go to the cards. In
  `server/rules/decisions.ts` they have a new ending, `cards`. In
  `server/rules/scoring.ts` (`cardEnd`), `validateCard` requires their
  result round on a scored card, scores it like any other round (10–10
  allowed, 0–0 refused) and refuses rounds after it. `KO` `TKO` `RTD` `DQ`
  keep the 0–0 stoppage round. RTD stays like a TKO for now; its round and
  code are open questions. SPEC §5 is edited to match.
- **D23**: deleting a finalised bout is guarded twice and the user chooses
  reset or keep. Deleting bouts never deletes their event; deleting the
  event itself is unchanged.
  - SPEC *API* (`?records=reverse|keep`, `409`) and *Front end* (the
    dialogs) describe it, and `server/db/event.ts`'s comment says it.
  - The work has its own task, `tasks/guarded-bout-delete.md`, listed in
    PLAN.
  - `tasks/delete-finalised-bout.md`, whose promise D23 supersedes, closes
    with its boxes answered or moved.
- **D24**: the sheet's under-9 rounds are 9 less one-point deductions,
  which answers task 03's open note on 8/7 rounds.
  - The default reason `knockdown` is Claude's pick from Erez's "general
    or KD".
  - The deductions are noted `reason assumed (import)`, which keeps task
    07's marker meaningful.
  - IMPORT.md now names this as the importer's one inference.
- **D25**: a bout's standing comes from the last TBRB list prior to the
  fight; off the list is unranked. The history tool re-derives the ranks of
  imported bouts. TBRB.md, SPEC §7 and SPEC *Testing* are edited to match.
  The same-day and age-limit edges are open.
- **D26**: contracted weight instead of a catchweight class, and a marked
  missed weight. Filed as `tasks/contracted-weight-and-missed-weight.md`,
  placed before task 10 in PLAN and noted as pending in SPEC *Data model*.
- **D27**: no per-bout import-batch link. IMPORT.md's re-run key is now
  event date + fighter names.

New open tasks, each listed in PLAN:
- `tasks/questions-2026-11-03.md`, seven questions, each with its interim
  rule: event delete with finalised bouts; keep vs recompute; 9/9 rounds;
  same-day and stale TBRB lists; RTD's round and code; importing TD/T;
- `tasks/tbrb-rank-across-classes.md`;
- `tasks/sheet-deduction-colours.md`.

Tests:
- `tests/rules/scoring.test.ts`: a new D22 test for TD and T: the scored
  last round, 10–10, 0–0 refused, rounds after refused, gaps, a missing
  round, unscored. TD and T are out of the stoppage loop, and the old "T
  on 0–0 is valid" case is removed.
- `tests/rules/decisions.test.ts` lists the `cards` codes.
- `tests/db/tables.test.ts`: the delete test is split.
  - One test shows that deleting bouts, including the last, leaves the
    event. That is a regression check only: the database cannot delete a
    parent anyway, and D23's rule is the API's, tested under
    `tasks/guarded-bout-delete.md`.
  - The other shows that deleting an event takes its bouts and their
    rounds.

A reader that had not seen the work checked the diff and the docs against
Erez's words. Its findings are fixed above: misattributions, unfiled
consequences, contradictions with IMPORT.md, SPEC, PLAN and task 07, the
missing negative tests for `T`, and an overstated test.

Run by Claude on the Mac, Deno 2.9.8: `deno task test` 70/70, and `deno
task check`, `deno lint` and `deno fmt --check` clean. The migration's
"never changed" comment is left as written (migrations are not edited once
applied); D25 records the override.

Recorded in `07194ba`.

### Up and Down step the number boxes

2026-11-20. Up and Down step the number boxes.

- **Rule** (`front/entry.ts`): `stepped(text, by, { min, max, start })`;
  `steppedPoints(text, by)` for a score box; `stepKey(event)`, the step of
  a bare Up or Down, 0 otherwise.
- **Dialogs** (`front/dialog.ts`): `arrowStep(limits)`, a keydown handler
  that steps a box that is not read-only on a bare arrow (`stepKey`) and
  fires its `input` event. It is
  on:
  - `front/bout-form.ts`: scheduled rounds (1 to `MAX_ROUNDS`, start 12);
  - `front/deduction-form.ts`: points (1 to 10);
  - `front/decision-form.ts`: the round (1 to the scheduled rounds; read
    only for a points decision, so not stepped) and the six judges' totals
    (0 to ten a round, start at the most);
  - `front/fighter-form.ts`: the five record counts (from 0).
- **Scorecard** (`front/bout-page.ts`): `keydown` sends a bare Up or Down
  (`stepKey`) to the new `step()`, which steps a points box between 9 and
  10 (`steppedPoints`: empty → 10, a lone 1 up to 10),
  sets the points and keeps focus, and does nothing on a finalised card.
- **Docs**: SPEC's scorecard paragraph says Up and Down step the score
  boxes and the dialogs' number boxes, which stay text. `deno task record`
  compiled this file's decision into `docs/DECISIONS.md` and added the task
  to `docs/PLAN.md`.

Tests: `tests/front/forms.test.ts` adds a test of `stepped`: one up and
down, held at the limits, an empty box at its start, the score box between
9 and 10, a judge's total from 120, and a time or a decimal left alone;
and a test of `steppedPoints` (a lone 1 included) and of `stepKey` (bare
arrows step, any modifier or composing does not).
`git diff tests` adds lines only.

Verified 2026-11-20 by Claude:
- `deno task test` (224 passed), `deno task check` and `deno lint front`
  run.
- Not seen in a browser. Pressing the keys in each box is Erez's.

Recorded in `28e1e4d`.

### The grid mark as the app's icon

2026-11-20. The grid mark is the app's icon.

- **Icons** (`front/`): `favicon-32.png` cut tight around the grid, and
  `apple-touch-icon.png` (180 px), `icon-192.png` and `icon-512.png` with a
  margin, all centred on the grid and made with `sips` from
  `docs/reference/brand/mark.png`.
- **Manifest** (`front/manifest.json`): the name, `start_url` and `scope`
  `./`, standalone, white, and the 192 and 512 icons.
- **Page** (`front/index.html`): links the favicon, the apple-touch icon and
  the manifest. `server/static.ts` already served `.png` and `.json`, so it
  is unchanged.
- **Originals**: moved from the repo root to `docs/reference/brand/mark.png`
  and `docs/reference/brand/logo.png`.
- **Docs**: SPEC's out-of-scope line says the manifest is carried and the
  service worker is not, citing D97; its `front/` line lists the manifest and icons.
  `deno task record` compiled this file's decisions into
  `docs/DECISIONS.md` as D97–D99 (D97 supersedes D10) and added the task to
  `docs/PLAN.md`.

Tests: `tests/front/shell.test.ts` adds a test that `index.html` links the
icon, the apple-touch icon and the manifest, and that the chamber serves
the icons as `image/png` and the manifest as JSON, with its icons served
too. `git diff tests` adds lines only.

Verified 2026-11-20 by Claude:
- `deno task test` (216 passed), `deno task check` and `deno fmt --check`
  all run.
- The icons were looked at, scaled up, to see the grid centred.
- Not seen in a browser tab, and not installed; Erez checks both.

Recorded in `46b28b5`.

### The class dropdown shows each limit

2026-11-07 (D46), in the same commit as
`tasks/contracted-weight-and-missed-weight.md`, whose weight dropdown it
labels.

v1 wrote `{name} ({lbs} lbs / {kg} kg)` (`front/src/components/Event.tsx`
in `~/dev/Boxing-Clever`, read only). `classText` in `front/format.ts` does
the same from the limits migration 002 seeded: "Flyweight (112 lbs /
50.802 kg)". Heavyweight reads "Heavyweight (no limit)", where v1's seed
gave it 200 lbs. `front/bout-form.ts` uses it for every class in the
dropdown. It is the only class dropdown in the app.

Tested in `tests/front/shell.test.ts`, with Flyweight and Heavyweight.
`deno task test` 183/183. Not checked in the browser by Claude.

Recorded in `7ecd883`.

### Contracted weight and missed weight

2026-11-07 (D26, D45; the class dropdown's limits are D46 and
`tasks/class-limits-in-dropdown.md`).

Where things are:
- `server/migrations/004-contracted-weight.sql` rebuilds `bout` (it starts
  with the rebuild line, so `migrate.ts` turns foreign keys off around it
  and checks every reference before committing). `weight_class_id` may
  now be null. The new columns are `contracted_weight REAL CHECK (> 0)`,
  in pounds, and `missed_weight_a`/`missed_weight_b`, each `INTEGER NOT
  NULL DEFAULT 0` and 0 or 1. `CHECK ((weight_class_id IS NULL) <>
  (contracted_weight IS NULL))` makes it exactly one of the two. Every
  existing bout keeps its class and gets no mark; the three bout indexes
  are made again.
- `server/db/bout.ts`: `BoutFields` carries the three new columns, written
  by `insertBout` and `updateBout`.
- `server/api/bouts.ts`: POST takes `weight_class_id` or
  `contracted_weight` (the other null or left out; neither or both is a
  400) and `missed_weight_a`/`_b` as true/false, false when left out. PATCH
  checks the bout as it would stand, so moving between a class and a
  contracted weight sends both, one null.
- `server/api/card.ts`: the snapshot's TBRB rank is null for a bout with no
  class (D45).
- `front/format.ts`: `boutWeightText` ("Flyweight", or "Contracted at
  150.5 lbs") and `missedWeight`. `classText` is D46.
- `front/entry.ts`: `readBoutWeight` turns the form's choice into the two
  fields. `titlesOffClass` takes a null class, and then every title is off
  it.
- `front/bout-form.ts`: the "Weight" dropdown lists the classes and
  "Contracted weight (no class)", which opens a box for the lbs. A
  "Missed weight" fieldset has a tick per fighter. With a contracted
  weight no title is offered, "+ New title" is hidden, a new title begun
  for the class is dropped on switching, and a title left on the line is
  refused on Save. The titles part moved to `front/bout-titles.ts`, since
  the form had grown to 486 lines; it is now 375. The move changed nothing
  else in it.
- `front/bout-page.ts` and `front/side-head.ts`: the scorecard's subtitle
  says the class or the contracted weight, and a side that missed weight
  shows a "MISSED WEIGHT" tag under its name. `front/event-page.ts` (the
  card) shows the same tag beside the name, and the class or the
  contracted weight in the class column. `front/style.css`: `.missed`.
- SPEC *Data model*, *Scoring* §7, *API* and *Front end*; IMPORT.md, for
  both sources; D45; PLAN.

Not done here: the fighter's history page. `/fighters/:id` does not exist
yet; task 09 builds it. Its API, `GET /api/fighters/:id/bouts`, already
answers both fields (tested), and SPEC *Front end* now says the fighter
card shows them as the scorecard does, through `boutWeightText` and
`missedWeight`. That acceptance box is left open for 09 to close. The
importers are tasks 10 and 11; IMPORT.md says how they map onto this.

Tests:
- `tests/api/weights.test.ts` (tier 3, new). A contracted-weight bout
  round-trips through POST, GET, the event's bouts, the fighter's bouts and
  a finalise. Neither, both, 0, a negative and a string are refused on
  POST, and on PATCH nothing changes. A bout moves to a contracted weight
  and back. The marks go neither, B, A, both, and back to B only; other
  PATCHes leave them; 1, "yes" and null are refused. A contracted-weight
  snapshot has a null TBRB rank even with a heavyweight list on file.
- `tests/db/migrate.test.ts` "migration 004": a finalised bout with its
  snapshot, a knockdown round and a belt, and a draft, come through with
  every column equal plus the three new ones. Rounds, deductions and belts
  are kept, no reference is broken, foreign keys are on, the indexes are
  back, deleting still cascades, and a bout with no class or weight is
  refused. The two migration 003 tests that ran every migration now
  migrate only to 003.
- `tests/db/tables.test.ts`: the schema refuses neither, both, a weight of
  0 and a mark of 2 or null.
- `tests/front/forms.test.ts`: `readBoutWeight`, "0.001" included, and
  `titlesOffClass` with no class. `tests/front/shell.test.ts`: `boutWeightText`, `missedWeight`
  and `classText`.

`deno task test` 183/183; `deno task check`, `deno lint` and `deno fmt
--check` clean; `deno task build` makes `front/dist/app.js`.

Run by Claude on a copy of Erez's `data/boxing.db` in the scratchpad
(`BOXING_DB` set, `deno task migrate`): "applied 4". The one bout kept
class 9, 12 rounds and its snapshot, with no contracted weight and both
marks 0. Its 24 round rows and 1 belt were kept, and `PRAGMA
foreign_key_check` was empty. Erez's own database is untouched until the
app is started on it, which migrates it (D29).

The independent reader (a read-only subagent over the staged diff) found
no server bug and these, all fixed before the commit:
- A new title begun for the class stayed open after switching to a
  contracted weight, and "Add title" would have saved it under the class
  no longer chosen. It is now dropped on the switch and never shown at a
  contracted weight.
- "0.001" lbs rounded to 0 and reached the server; the form now refuses
  it with its own message.
- IMPORT.md said `rules/weight.ts` reads "150lbs" and "10st 10lbs"; it
  does not, and the line now says task 11's parser does.
- The record claimed both migration 003 tests were pinned to 003; the
  second now is.
Left as it is: `front/entry.ts` is 461 lines and `front/bout-page.ts` 474,
over the ~400 split point; splitting either is its own change.

Not checked by Claude: anything in the browser. The bout form's weight
dropdown and box, the missed-weight ticks, and the tag on the scorecard
and the card are Erez's to try.

Recorded in `7ecd883`.

### Two writers on one database file wait for each other

2026-12-07. `server/db/connection.ts`: `openDatabase` sets the busy timeout (`BUSY_TIMEOUT_MS`, five seconds); `transaction` and `rehearse` begin with `BEGIN IMMEDIATE`; `server/db/migrate.ts` begins each migration the same way (the decision above). `docs/SPEC.md`'s Architecture line on transactions says so. `tests/db/busy.test.ts`, with each side a process of its own (`tests/helpers/busy-db.ts`, since the test may not write): one process holds the write lock a second while another, in `transaction`, reads and then writes, and the second, having asked for the lock before the first's commit, gets it only after and both rows are there (each side reports its clock); held longer than the timeout, the second fails with "database is locked" and writes nothing. Against the connection module as it was, the first test fails with "database is locked". Verified by `deno task test` (408 passed, 0 failed), `deno task check` and `deno lint server front scripts tests` clean.

Recorded in `ec26341`.

### Deleting a finalised bout

2026-11-03. Answered by Erez and recorded as D23, which supersedes this
task's promise: a finalised bout can be deleted with its result kept in
the records, because the user may choose that. SPEC *API* and *Front end*
state the flow. The building and its tests continue in
`tasks/guarded-bout-delete.md`; this task closes here.

Recorded in `07194ba`.

### The fighter card

2026-11-19. The fighter card at `/fighters/:id`, built to
`docs/reference/design/Fighter.dc.html`.

- **Titles held**: `server/rules/titles.ts` (`holderAfter`, `titlesHeld`),
  pure, as SPEC Scoring §8 now states. A side marked as having missed weight
  can neither take nor keep a belt, which goes vacant (the decision above).
  `listTitleLinesForFighter` in `server/db/bout-title.ts` reads every
  finalised bout carrying a title this fighter has fought for, whoever
  fought in it, in fight order, with both sides' missed-weight marks.
- **TBRB now**: `currentRanks` in `server/db/tbrb-snapshot.ts`, the
  fighter's row on each class's latest list.
- **Endpoint**: `GET /api/fighters/:id/standing` in `server/api/fighters.ts`
  answers both (`Standing`, exported to the browser through `front/api.ts`);
  404 for no such fighter. Nothing else in the API changed.
- **Page**: `front/fighter-page.ts`, routed in `front/app.ts`. It loads the
  fighter, their bouts, their standing, the events (for dates) and the
  reference lists. It shows the identity and record, with a "Champion" chip
  over the name when any title is held as witnessed (the decision above).
  Then TBRB now, titles held, and "As witnessed": one square per finalised
  fight, the number of fights watched with won, lost, drawn and no-contest
  counts (each of the last two only when there is one), and "First seen" with
  the date of the first. Then the fights newest first. Each
  row opens its scorecard (whole-row click, and the opponent's name as the
  link). Each row shows the date, this fighter's corner, the opponent with
  a missed weight noted and the titles with who brought each, the class or
  contracted weight with this fighter's own missed weight, the scheduled
  rounds, W/L/D/NC and how it ended ("not final" when reopened), the record
  that night, the rank then, and my card with their total first.
- **Helpers**: `front/format.ts` gains `howItEnded` (now shared by
  `resultText`, whose output is unchanged), `sideOf`, `outcomeFor` and
  `myCardFor`.
- **Fighters page**: each name in `front/fighters-page.ts` links to the
  fighter's card.
- **Styles**: `front/style.css` gains a block scoped to `.fighter-card` and
  its `fc-` classes. It uses its own colour properties and a system
  condensed font stack, and changes nothing for the other pages.
- **Docs**: SPEC gains Scoring §8, the API row and the card's layout under
  Front end. `docs/TBRB.md` says what "now" means.

Tests:
- `tests/rules/titles.test.ts`, tier 1, covers §8: the winner takes the
  title, a draw or NC leaves it with the holder, vacant stays vacant, and
  the last bout decides whoever fought in it. On missed weight: a heavy
  winner or a heavy holder who wins, draws or ends in an NC leaves it
  vacant; a heavy holder who loses loses it to the challenger; a heavy
  challenger in a draw leaves it with the holder.
- `tests/api/fighters.test.ts`, tiers 2–3, covers the standing endpoint:
  404s, an empty answer, and a sequence where a not-final result moves
  nothing. A bout entered later but fought earlier doesn't override, and a
  draw keeps the belt with the holder. A fight without this fighter takes
  it from them. Rank comes from the latest list per class, and a class whose
  latest list leaves them off is absent. A heavy challenger who wins over
  HTTP leaves the belt with neither fighter.
- `tests/front/shell.test.ts` covers the new format helpers.

Verified 2026-11-19 by Claude: `deno task test` (208 passed) and
`deno task check` run green. `deno lint`'s two errors are in
`.claude/hooks/check-unit.test.mjs`, from before this change. Not yet seen in
the browser: that is Erez's, with 09's last box. The review's three items
are answered in this change. The third, a winner who missed weight, was
answered by Erez's rule.

Recorded in `9586ade`.

### A chosen fighter's name stays editable; the winner is up front

2026-11-26. `front/bout-form.ts`: `fighterField` draws one box per side at all times; with a fighter chosen it holds their name (class `chosen`) and their record is under it, the matches list is drawn only while nobody is chosen, and the "change" button is gone. Going into a chosen box selects its text; `search` passes what is typed through `sideTyped` and lets go of the fighter unless the box still holds their name; `choose` empties the search text; Enter in a chosen box does nothing. On a finalised bout the box is read-only and `search` returns at once (D30). `front/entry.ts` gains `sideText`, `sideTyped` and `winnerChoices`. `front/decision-form.ts`: the winner fieldset is first, a `button.win` per choice with `aria-pressed`, a single-answer decision shown pressed as "Draw" or "No winner" (they showed as "draw" and "none"); a new `noWinner` state marks the fieldset when Finalise finds no winner, with the message "pick the winner" in place of "who won?", and is cleared by picking a winner, changing the decision or the cards filling it in. `front/style.css`: `input.chosen`, `.record.of-chosen`, `.winner-row`, `button.win` and the `missing` mark; the old chosen-line rules now name `div.chosen`, which the event form's venue still uses; the radio row's rule is removed. The chosen name is 1.2rem, not the old line's 1.5rem, so a name with a nickname fits the box. `docs/SPEC.md` says both. `tests/front/forms.test.ts`: what the box makes of typing, and the winner choices per decision.

`deno task test`: 280 passed; `deno task check` and format clean; `deno lint` reports two unused names in `.claude/hooks/check-unit.test.mjs`, there before this change and not touched. Claude looked at both dialogs once in the app's browser pane, standalone on a scratch database: the winner buttons, the red mark after Finalise with none picked, and a click or Shift+Tab into a chosen name selecting it so that typing replaced it. That is one Chromium; the two boxes left open are Erez's, on his own browser.

Recorded in `fe0ce20`.

2026-11-26, answering the review above, in the same commit. `front/bout-form.ts`: `choose` selects the name when the cursor is in that side's box (the box carries `data-side`), so a fighter chosen with Enter is replaced by the next key; a mouse press on a chosen box that does not have the focus is noted (`#entered`, set on mousedown and cleared on mouseup and blur) and the mouseup of that same click is prevented, so the click that brings the focus does not put the caret down over the selection; a click in a box that already has the focus, from an earlier click, from Tab or from the dialog opening on it, places the caret. A box with search text, and a finalised bout's box, select nothing, as before. `front/decision-form.ts`: `answered()` clears the mark and its message together and leaves any other error; it is used by a winner button, by the cards filling a winner in, and by a change of decision only when the new decision has its winner. The second decision above was rewritten before it was ever committed: it states the keyboard behaviour, describes the buttons as the dialog's own, restates D103's row-of-buttons rule and supersedes D103.

`deno task test`: 280 passed; `deno task check` and format clean. Not seen in a browser after these fixes, and never in Safari: the Safari line above is left open, and is covered by Erez's first open acceptance box if Safari is where he scores.

Recorded in `fe0ce20`.

2026-11-26, answering Erez's round above. Every line of it is ticked as read in the code; the ones Claude also saw in the browser pane are named below, and seeing them is still Erez's.

`front/bout-form.ts`: a new `listOpen` state names the side whose matches show (`listShown` in `front/entry.ts`). `fighterField` wraps the label and the list in `.combo` and draws the list as `ul.found.drop` over the form, only while open; typing, Down, a press or a focus in a box that holds text open it; Escape (stopped there, so the dialog does not take it), leaving the box and choosing close it; a press inside the list is kept from taking the focus, so a click on a match is not lost to the list closing. `searchKey` is given only the matches showing, so Enter with the list closed judges the text as Save does. "+ Fighter" is the list's last row and a line of its own under the box. Under a chosen name are the record and "Edit", which calls the new `editFighter`: the fighter form on that fighter, its answer put into the dialog's list and the side. `front/bout-page.ts`: `editBout` and an "Edit bout" button in the bar, draft and final: it saves a dirty card in turn, waits for the saves, opens `BoutForm` on the stored bout, then reads the bout and the lists again and keeps the entries and deductions as typed when `typedCardStands` (`front/scorecard.ts`), else takes them from the stored card. `front/style.css`: `.combo`, `.of-chosen`, `.add-line`, a white ground for the dropped list in a dialog, and the Fighter label's small capitals reached inside `.combo`. `docs/SPEC.md` says each. No server change.

Tests: `listShown` and `typedCardStands` stated in `tests/front/`; `tests/api/card.test.ts` holds that a draft's fighter replaced by PATCH leaves the rounds scored. `deno task test`: 283 passed; `deno task check` and format clean. In the browser pane, standalone on a scratch database, one Chromium, Claude saw: eight matches lying over the form; Escape and a click elsewhere closing them with the text kept; Down opening them; from a scorecard with round 1 scored and one box of round 2 typed, "Edit bout" saving round 1, the fighter changed by typing over the selected name, "Edit" opening the fighter form and its saved record shown in the bout dialog, and the scorecard afterwards with the new fighter, round 1 and the lone box of round 2. Not seen: a finalised bout, a change of rounds, Cancel, Safari.

Recorded in `948a6f3`.

2026-11-26, answering the item above in the same commit. `front/bout-form.ts`: the rows of the dropped list, the matches and its "+ Fighter", carry `tabindex="-1"`, so Tab from the box goes to the "+ Fighter" line under it, which is drawn whether the list is open or not, and the list's rows are reached by the mouse and the arrows as before. `deno task test`: 283 passed; `deno task check` and format clean. This one attribute was added after the reader's read and has not been read cold or seen in a browser; the boxes above are ticked from the code.

Recorded in `948a6f3`.

2026-11-26, answering the open line of the review item "A chosen box that keeps the focus while the window is away is not selected by the click that brings the window back", which Erez tried and found to fail ("jajoe"). `front/bout-form.ts`, `fighterField`: the box's blur notes a box left with the window (`#away`), its focus notes the return (`#back`) and selects the name as before, and the mousedown takes the press as entering by `pressEnters` (`front/entry.ts`, with `SAME_CLICK_MS`) or while `#away` is still set, so that click's mouseup is prevented and the selection stands. Nothing outside `fighterField` listens to the window. `docs/SPEC.md` says the name is selected by that click too; `tests/front/forms.test.ts` states `pressEnters`. `deno task test`: 284 passed; `deno task check` and format clean. Leaving the window cannot be done from the browser pane, so this was not seen running by Claude: the review line stays unticked until Erez has tried it.

Recorded in `f90309c`.

2026-11-26, answering the two items above in the same commit. `front/bout-form.ts`, `fighterField`: a press taken as entering has its default prevented and the box is focused and its name selected there, in the mousedown, so the press neither puts a caret down nor starts a drag, whichever of the focus event and the press came first; the mouseup guard stays. The second item changes no code: coming back from another browser tab is as coming back by the keyboard, the name selected on the return and a later click placing the caret, and the earlier line's "or tab" is to be read so. `deno task test`: 284 passed; `deno task check` and format clean. In the browser pane, one Chromium, on a scratch database: a real click into a chosen name from elsewhere selected all of it, and a second click placed the caret; the window's leaving and return could only be imitated there, by sending the box its blur, focus and mousedown from a script, in both orders, which left the whole name selected and the press prevented, and a press 400 ms after the return not prevented. The real thing, leaving the window and clicking back, is Erez's to try. This fix was made after the reader's read and has not been read cold.

Recorded in `f90309c`.

### The fighters page starts folded

2026-11-28. `front/fighters-page.ts` keeps the letters that are open (`open`, empty at first) instead of those that are folded, and a folded letter renders its row alone; the `.fl-preview` rule is gone from `front/style.css`. `docs/SPEC.md` says the page starts folded. `tests/front/fighters.test.ts` checks that a new page has every letter folded and that a letter opens and folds on its own. Verified by `deno task test`, `deno task check`, `deno fmt --check`, `deno lint` and `deno task build`. Not seen in the browser: that is Erez's box.

Recorded in `5169c6e`.

### "Filed" shows the days lists were stored, not only the pages filed

2026-12-02. `server/db/tbrb-snapshot.ts` gains `listStoredDays`, and `server/api/tbrb.ts` answers `GET /dates` with it and exports `StoredDay`, which `front/api.ts` re-exports. `front/tbrb-filings.ts`: `filingMonths` takes the stored days and gives each month the days with no filing under them, a stored day before 2023 opening the list at its month as a filing does; `covered` says whether a month holds lists; `filedHeading` counts those; `storedText` is a stored day's line; the list shows the stored days under the filings. `front/tbrb-history-page.ts` reads the filings and the days together (`readFiled`), when the page opens and after a filing; if either cannot be read, "Filed" says the list of months filed and stored could not be, and the form still works. SPEC gives the route and the list; TBRB.md the list. `tests/front/tbrb-history.test.ts` covers a month with a stored day and none, a day with a filing showing the filing alone, the heading's count, a stored day's line and a stored day before 2023, with the earlier calls given no stored days. The history tool's API tests, past the ~400-line budget at 574 lines, moved unchanged from `tests/api/tbrb.test.ts` (now 245 lines, task 12's routes) to `tests/api/tbrb-history.test.ts`, which adds the route's answer after two daily runs and a filing; the two files hold the 18 tests there were and the new one. Verified by `deno task test` (389 passed, the same before and after the split), `deno task check`, `deno fmt --check` and `deno task build`. On a copy of `data/boxing.db`, `GET /api/tbrb/dates` gave 2023-07-18, 2024-04-11, 2025-04-04 and 2026-11-28 with 17 classes each, and 2026-12-01 with 3, and the log of filings was empty: all five show as stored, not through the page, November among them. Not looked at in a browser; the second box is Erez's.

Recorded in `a544157`.

### Guarded bout delete

2026-11-07, with task 08 (D37). The event page's dialogs, in
`front/bout-delete.ts`, opened from each bout row's "delete" in
`front/event-page.ts`. A draft asks "Delete … ? Its card goes with it" and
deletes on Delete (204). A finalised bout asks "This is a finalised fight
(…). Are you sure?". On "Yes, go on" it sends the delete with no choice,
takes the 409's `preview`, and shows both records now and if reset, with
*Delete and reset the records* (disabled, with the reason, when
`reverse_possible` is false), *Delete and keep the records* and *Cancel*.
It then says what was done: the records before and now. The page reads the
card again however the dialog closes. The preview types (`DeletePreview`,
`DeleteDone`) are now exported from `server/api/bouts.ts`, so the browser
reads the server's own shapes.

Checked by Claude in the desktop app's browser pane on a scratch database:
- A finalised KO (Usyk 23-0-0 (15 KOs), Fury 34-1-1) showed both
  questions, then "Now / If reset" with 22-0-0 (14 KOs) and 34-0-1.
- *Delete and reset* deleted the bout and set both records back; the event
  stayed, "No bouts on this card yet".
- A draft bout went after the single question.

Found and fixed during that run: the done step's table read "Now / Now"
(now "Before / Now"), and it still offered Cancel (a dialog that has done
its work now only closes). Not run in the pane: *Delete and keep*, and the
reverse-impossible case. The API tests (task 04) cover both on the server.

Left open: the last box. Erez has not run it.

Recorded in `17f14ff`.

### The logo in the header

2026-11-20. Erez's logo is in the header, and the header is restyled.

- **Logo** (`front/logo.png`): cut tight around the logo's content in
  `docs/reference/brand/logo.png`, scaled to 87 × 144 px with `sips`.
- **Header** (`front/index.html`): the brand link holds the logo image,
  `alt="Boxing Clever"`, 43 × 72; the nav is unchanged.
- **Styles** (`front/style.css`): the `header.top` rules are rewritten (full-width
  rule, content aligned to 80rem, the logo 4.5rem high, the current section
  underlined), and `header.top` joins the shared `--ds-*` rule.
  `--measure` is 80rem, and the per-page `main:has(...)` widening is
  removed.
  `front/app.ts` is unchanged.
- **Docs**: SPEC's `front/` line names the logo in the header. `deno task
  record` compiled this file's decisions into `docs/DECISIONS.md` as D100–D102 (D102 supersedes D81)
  and added the task to `docs/PLAN.md`.

Tests: `tests/front/shell.test.ts` adds a test that the header holds the
logo with its alt text beside the two section links, and that the chamber
serves `logo.png` as an image. `git diff tests` adds lines only.

Verified 2026-11-20 by Claude:
- `deno task test` (217 passed), `deno task check` and `deno fmt --check`
  all run.
- The logo image was looked at, at its stored size.
- Not seen on the page; Erez checks it in the browser.

Recorded in `83e82d0`.

### The header to the design, and the End bout dialog's labels

2026-11-20. The header to the design, the scorecard's bar in it, and the
End bout dialog's labels on one line.

- **Header** (`front/index.html`): the brand link holds `mark.png` and
  "Boxing Clever"; an empty `#page-bar` follows the sections.
  `front/mark.png` is new (56 px, cut as the favicon is, with `sips`);
  `front/logo.png` is removed.
- **Scorecard** (`front/bout-page.ts`): the bar's markup moves out of
  `view()` into `bar()`, unchanged but for the crumb, which becomes a
  `nav` starting "Events /". `render()` renders it into `#page-bar` while
  the page is mounted (`#shown`, set in `mount()`), and `unmount()` clears
  it.
- **Section marking** (`front/app.ts`): `markNavigation` selects
  `header.top > nav a`, so the crumb is never marked (from the review).
- **Labels** (`front/decision-form.ts`, `front/fighter-form.ts`): Round,
  Time and Weight wrap their words and hint in `<span class="label">`.
- **Styles** (`front/style.css`):
  - The header is a wrapping row, `min-height: 4rem`, with the mark at
    1.625rem and the name in `--ds-display` 800 capitals. The section
    rules are scoped to `header.top > nav`. `#page-bar` is `display:
    contents`, and the sections hide when it holds a `.bp-bar`.
  - The bar's rules are `.bp-bar` rather than `.bout-page`; it takes the
    rest of the row with no rule or padding of its own, and the crumb's
    links are muted.
  - `dialog.form label > .label` joins the small-capitals rule.
- **Docs**: SPEC's `front/` line names the mark and the slot, and its
  scorecard line puts the bar in the header's row. `deno task record`
  compiled this file's decisions into `docs/DECISIONS.md` as D106–D108
  (D106 supersedes D100, D107 supersedes D78) and added the task to
  `docs/PLAN.md`.

Tests: `tests/front/shell.test.ts`'s header test is rewritten to this
file's first decision, which supersedes the one it stated (D100): the
brand link holds `mark.png` with an empty `alt` and the words, the
sections are there, `#page-bar` is there, and the chamber serves
`mark.png` as an image. The rest of `git diff tests` is unchanged.

Verified 2026-11-20 by Claude:
- `deno task test` (218 passed), `deno task check`, `deno fmt --check` and
  `deno lint front` all run.
- Not seen in a browser. The header's height, the scorecard fitting the
  screen and the dialog's boxes lining up are Erez's to check.

Recorded in `9e5e00b`.

### Who brought a title in may be not recorded

2026-11-22. A title line's holder may be null, meaning not recorded (D127).

- `server/migrations/008-holder-not-recorded.sql` rebuilds `bout_title` with `holder_side` nullable and copies every row as it is. Nothing refers to that table, so it is not one of the rebuilds that turn foreign keys off.
- `server/rules/titles.ts`: `TitleLine.holder_side` may be null. `holderAfter`'s code is unchanged: a winner takes the title, and a draw or no contest with no holder falls through to null. `server/db/bout-title.ts`: `HolderSide` includes null.
- `server/api/bouts.ts`: `holder_side` is nullable in the titles schema; the field itself is still required.
- `front/format.ts`: `holderText` names who brought a title in, "vacant", or "holder not recorded". `front/event-page.ts` and `front/fighter-page.ts` use it where each had its own expression, which printed "vacant" for anything that was not a side. `front/bout-titles.ts`: who brought a title in is now a dropdown of four (`holderChoices`, `holderOf`), the fourth "Not recorded"; it was a row of three buttons. `front/bout-form.ts`: the `Holder` type includes null. The scorecard's champion chip (`beltsOf`) needed no change: it lists the belts whose holder is that side.
- `docs/SPEC.md`: the data model row, Scoring §8, the bouts API row, the event card and the dialogs paragraph, which now names the holder as a dropdown.
- Tests: `tests/rules/titles.test.ts` (winner, draw, no contest, missed weight, and a draw after a bout that named a holder), `tests/api/bouts.test.ts` (PATCH and GET with null; a missing field is 400), `tests/db/migrate.test.ts` (migration 008; the two migration 007 tests now stop at version 7, since they asserted that a full migrate applied only 7), `tests/front/shell.test.ts` (`holderText`), `tests/front/forms.test.ts` (the four choices and the holder each gives).

Verified 2026-11-22 by Claude: `deno task test` 242 passed, 0 failed; `deno task check` clean. On a copy of the dev database in the scratchpad: `deno task migrate` applied 8, the four title lines read the same before and after, `PRAGMA foreign_key_check` empty; with the chamber served from that copy on port 8899, `PATCH /api/bouts/:id` with a null holder answered 200 with it, and `GET` read it back. `deno lint` reports two unused variables in `.claude/hooks/check-unit.test.mjs`, which this change does not touch. The review's one finding was answered before the commit: the holder is a dropdown. Not verified in the browser, the dropdown included; that box is Erez's.

Recorded in `7d39763`.

### A knockdown logged before its round is scored is kept

2026-11-20. A knockdown logged before its round is scored is saved with
that round under way.

- **Rule** (`server/rules/scoring.ts`): `isUnderWay(card, round, last)`,
  exported; `validateCard` accepts such a round in place of a scored one.
- **Page's bookkeeping** (`front/scorecard.ts`):
  - `scoredRounds(card)`: the stored rounds less a round under way.
  - `entriesOf` fills only the scored rounds, so a round under way loads
    empty.
  - `draftToSave` adds round n+1 at 0–0 when a deduction is in it, n+1 is
    past what the server holds scored and within the schedule, and the card
    has no result. Its default `stored` is `scoredRounds`.
- **Scorecard** (`front/bout-page.ts`): the count of stored rounds is
  `scoredRounds` of the card loaded or sent, not its length.
- **Fighter card** (`front/format.ts`): `myCardFor` does not count a round
  under way as scored (from the review).
- **Docs**: SPEC §4 allows a draft's round under way; SPEC's scorecard
  paragraph says the save keeps such a deduction. `deno task record`
  compiled this file's decision into `docs/DECISIONS.md` as D116 and added
  the task to `docs/PLAN.md`.

Tests: `tests/rules/scoring.test.ts` adds that a draft may end 0–0 with a
deduction, and not mid-card, not without a deduction in it, not with a
result, not finalised. `tests/front/scorecard.test.ts` adds the sequence
over HTTP: round 1 scored and a knockdown in round 2 saved; reloaded with
the knockdown, round 2 empty, one round counted; round 2 half typed, sent
and reloaded still under way with the knockdown; round 2 scored, 10–8
refused and 10–9 sent and reloaded with the knockdown and two rounds
counted; and, back under way, a KO in round 2 stored with the knockdown.
The rules test adds a lone round 1 under way (accepted) and one after a
gap (refused). `tests/front/shell.test.ts` adds that "My card" says
nothing for a card holding only a round under way and counts the
knockdown once rounds are scored. `git diff tests`
adds lines only; the earlier tests, including "a 0–0 round mid-card is
not a valid state … nor in a draft" and "a draft with a deduction … the
typed rounds no longer fit is not sent", pass unchanged.

Verified 2026-11-20 by Claude:
- `deno task test` (229 passed), `deno task check`, `deno lint front` and
  `deno fmt --check` run.
- Not seen in a browser. Logging a knockdown, leaving and coming back, and
  ending the bout in that round are Erez's to check.

Recorded in `8ced412`.

### A kept result is stored, so a recompute keeps it

2026-11-16. The table: `server/migrations/006-record-adjustment.sql` adds `record_adjustment` (fighter_id, won, lost, draws, nc, kos, bout_description, bout_date). Its reference to `fighter` has no cascade, so deleting a fighter who still has one is refused; a merge moves them first. `server/db/record-adjustment.ts` inserts, lists a fighter's (oldest fight first) and repoints them.

The delete: in `server/api/bouts.ts`, `DELETE /api/bouts/:id?records=keep` writes one row per fighter in the delete's transaction. Each row holds what the result added to that fighter's record (`recordDelta`, the same arithmetic as finalise), the description `<A> vs <B>, <decision code>` and the event's date. `?records=reverse`, a refused delete and a draft's delete write none. The answer to the delete is unchanged.

The merge: in `server/api/fighters.ts`, the preview adds the duplicate's kept results to `target.after` and counts them in `kept_results`, and POST moves the rows to the target in the merge's transaction (D61). `front/merge-form.ts` lists the kept results under *Moving* when there are any, and the line under the table names them among what is added to the record.

SPEC *Data model* has a `record_adjustment` row, and its `fighter` row says that `scripts/recompute-records.ts` adds each fighter's adjustments to what it rebuilds. SPEC *API* says the same for the keep delete, the merge preview and the merge. The script itself is not written yet (D13); nothing here runs it.

Tests:
- In `tests/api/delete.test.ts`: keep stores each side's counts for a UD, a KO (with the ko), a draw and an NC, with the description and the date. Keep also stores the result when a hand-corrected record makes reverse impossible. Reverse, a refused delete and a draft's delete store nothing.
- In `tests/api/merge.test.ts`: a duplicate's kept KO is in the preview (`kept_results` 1, `target.after` one more win and ko); after the merge it is in the target's record, and its row is the target's. A merge that fails at the last step leaves the row with the duplicate.
- `tests/api/fighters.test.ts`: the empty merge preview has `kept_results: 0`.
- `tests/db/migrate.test.ts`: `record_adjustment` is among the tables a fresh database gets; the 005 test now migrates only to 005.

`deno task test` 195/195, `deno test -A` 427/427, `deno task check`, `deno fmt --check` and `deno task build` clean. `deno lint` reports two unused variables in `.claude/hooks/check-unit.test.mjs`, which this change doesn't touch. Not checked by Claude in the browser: the merge dialog's new line.

Recorded in `e351ada`.

2026-11-16, answering the review above (D62). `record_adjustment` has an `opponent_id` (migration 006, not yet run anywhere, so it was changed in place), and the keep delete writes each fighter's opponent. `server/db/record-adjustment.ts` gains `countAdjustmentsBetween`; `repointAdjustments` now moves the duplicate both as fighter and as opponent. `mergePlan` in `server/api/fighters.ts` refuses with the existing "fought each other" `409` when either a bout or a kept result is between the two, for GET and POST alike. SPEC's `record_adjustment` row and merge row say so.

Tests: `tests/api/delete.test.ts` checks the opponent on every kept row. `tests/api/merge.test.ts` adds three tests: two who met in a kept fight can't be merged either way round, and nothing changes; a fight between them deleted with reverse doesn't stop the merge; merging the opponent of a kept fight repoints the other fighter's row, so the target and that fighter then count as having met. The earlier merge tests (third-fighter kept results added and moved; a bout between them refused) still pass unchanged.

`deno test -A` 430/430, `deno task check` and `deno fmt --check` clean.

Recorded in `e351ada`.

### The scorecard's marquees before the first save, the titles at stake, and VS at the top

2026-11-20. The scorecard's marquees show the fighters before the first
save, the titles at stake are named, and VS is level with the names.

- **Helpers** (`front/format.ts`): `standingOnTheNight(bout, side,
  fighter)`, which takes an imported bout's own result off the fighter's
  record (`recordChange`, `applyDelta`), and `titlesAtStake(bout, titles)`;
  `Fighter` is imported from `api.ts`.
- **Marquee** (`front/side-head.ts`): the record, weight and colours come
  from `standingOnTheNight`; the rank from `rankOf`, unchanged. The unused
  `recordOnTheNight` and `weightOnTheNight` imports go.
- **Scorecard** (`front/bout-page.ts`): the class line becomes a
  `.bp-class` block holding it and, when titles are at stake, a
  `.bp-stakes` line.
- **Styles** (`front/style.css`): `.bp-class` is a centred column, its
  lines styled by `.bp-class p` and the quiet `.bp-class p.bp-stakes`.
  `--bp-name-size` on `.bp-marquees` sets the name's size; `.bp-corner` is
  a fixed 1.75rem high; `.bp-vs` is top-aligned with the padding that puts
  it on the first name line.
- **Docs**: SPEC's scorecard paragraph says what the marquee shows before
  the snapshot and that the titles fought for are under the class. `deno
  task record` compiled this file's decisions into `docs/DECISIONS.md` as D113–D115
  and added the task to `docs/PLAN.md`.

Tests: `tests/front/shell.test.ts` adds a test of `standingOnTheNight`
(before the snapshot, after it where the fighter has changed, an imported
finalised bout for each side, a draft, and with no fighter loaded) and of `titlesAtStake` (none, one, two). `git diff tests`
adds lines only, besides the import lines.

Verified 2026-11-20 by Claude:
- `deno task test` (226 passed), `deno task check` and `deno lint front`
  run.
- Not seen in a browser. A fresh card's marquees, the titles line and VS's
  place are Erez's to check.

Recorded in `ded0950`.

### The two sides' figures on one line

2026-11-23. `front/style.css`: `.bp-stats` takes `margin: auto 0 0` (its quarter-rem of space above kept as padding), with the reason beside it. No markup changed. `docs/SPEC.md` says the figures are on one line. `tests/front/shell.test.ts` holds the three rules the alignment rests on, as the sticky header's test does for its own. `deno task test`: 278 passed; `deno task check`, lint and format clean. Not seen in a browser by Claude; the last box is Erez's.

Recorded in `b43bc1d`.

### A champion's four figures on one row

2026-12-03. A side's figures shrink a little before they wrap.

- **Styles** (`front/style.css`): `.bp-stats` has a column gap of
  `clamp(1rem, 2.67vw, 2rem)` (was 2rem), and `.bp-stats dd` a size of
  `clamp(1.15rem, 2vw, 1.5rem)` (was 1.5rem), with the reason in the comment
  above `.bp-stats`. Wrapping, the foot alignment (D150) and every other rule
  are unchanged. No markup changed.
- **Docs**: SPEC's scorecard line says a side's four figures are on one row
  at a laptop's width. `deno task record` compiled the decision and added
  the task to `docs/PLAN.md`.

Tests: `tests/front/shell.test.ts`'s test of the figures' alignment also
holds the two new rules, as it holds the others (the rules' text, not the
layout). `deno task test` (394 passed) and `deno task check` green, run by
Claude 2026-12-03. Not seen in a browser by Claude: the last box is Erez's.

Recorded in `3ae71ec`.

### A weight typed wrong on the night can be mended; the marquee's rank says "#9"

2026-12-03. A draft's weight and colours follow the fighter's edit; stone
must be whole stones at the form; the marquee's rank is "#9".

- **Mend on the night** (`server/api/fighters.ts`): PATCH reads
  `?bout=` (`400` when not a positive whole number) and passes it to the
  fighter save, which, in the same transaction, calls `mendTonight`. That
  writes the fighter's weight, unit and colours into the named bout's
  snapshot with `setSideWeightAndColours` (`server/db/bout.ts`, new) when
  the bout is theirs, a draft, not `no_snapshot`, their side taken, and no
  later bout of theirs taken or finalised. The record and rank columns are
  not touched. `front/fighter-form.ts` takes the bout's id as a fifth,
  optional argument and adds `?bout=` to its PATCHes (`onBout`);
  `front/bout-form.ts` `editFighter` passes the stored bout's id only when
  the chosen fighter is already that bout's fighter on that side. The
  scorecard already reads the bout again when Edit bout closes (D194).
- **Stone entry** (`front/entry.ts`): `readWeight` in stone refuses input
  whose first part is not a whole number, with the message "stone is "S L O"
  in whole stones, e.g. "9 5 3"; a decimal is lbs or kg". The rules'
  `parseStoneLbsOz` is unchanged (D195).
- **Marquee rank** (`front/format.ts`, `front/side-head.ts`):
  `rankUnderLabel` gives "#N" or "Champion"; the marquee's TBRB stat uses
  it. `rankText` and the fighter card are unchanged (D196).
- **Docs**: SPEC §7 names the new exception to the snapshot's never
  changing, the `/api/fighters/:id` row says what PATCH now also does, and
  the scorecard line gives the rank's form. `deno task record` compiled the
  three decisions as D194–D196 and added the task to `docs/PLAN.md`.

Tests: `tests/api/fighters.test.ts` adds three tier-2 tests over HTTP: a
mend from a draft's dialog reaches its snapshot with the record kept and
the other side untouched; no `?bout=`, a bout not yet saved, a bout the
fighter is not in and a finalised bout are left alone, and `?bout=x` is
`400`; a later bout not yet saved does not stop tonight's mend, and once
saved it does, and is itself mended. `tests/api/card.test.ts`'s §7 test, which stated
D32's "nothing after changes it", now states the amended rule: the weight
and colours follow while a draft, then stay once finalised, and the record
does not follow. `tests/front/forms.test.ts` adds the refused and accepted
stone entries; `tests/front/scorecard.test.ts` adds `rankUnderLabel`.
`deno task test` (394 passed) and `deno task check` green, run by Claude
2026-12-03. Cattarall's marquee in the running app is Erez's box.

Recorded in `a19554c`.

### Merge asks before records move

2026-11-07, with task 08 (D37). The merge dialog, in
`front/merge-form.ts`, opened from "merge…" on each row of `/fighters`. The
row's fighter is the duplicate. You search for the real fighter, and
picking one fetches `GET /fighters/:id/merge/:targetId`. The dialog shows
the target's record before → after, the duplicate's typed-in record marked
dropped, what moves (fights with how many finalised, aliases, TBRB rows),
and "Nothing changes until you approve". *Merge and add the results* posts
`?records=add`, and the dialog then says what was done, with only Close.
*Pick another* goes back to the search. The fighters list is read again
however the dialog closes. `MergePreview` is exported from
`server/api/fighters.ts` for the browser.

Checked by Claude in the desktop app's browser pane on a scratch database:
"O. Usyk" (3-0-0, no fights) merged into Oleksandr Usyk. The preview
showed 22-0-0 → 22-0-0, "3-0-0 (0 KOs) (dropped)", and 0 fights, aliases
and rankings. After approval the list held one Usyk. Not run in the pane:
a merge whose duplicate has finalised fights, so that the record moves.
The API tests (task 04) cover that on the server.

Left open: the last box. Erez has not run it.

Recorded in `17f14ff`.

### A merge keeps the record of the one who fought last

2026-11-28. The rule. `mergedRecord` in `server/rules/records.ts`, pure, picks the record of the copy that fought last (the decision above). `server/api/fighters.ts`'s merge plan dates each copy's last fight from its finalised bouts (`lastFinalisedDate`, new in `server/db/bout.ts`) and its kept results, and the preview now carries `duplicate.record`, both `last_fought` dates and `record_from` in place of `duplicate.record_dropped`; the merge writes that record as before. `front/merge-form.ts` shows the duplicate's record as kept or dropped, says who fought last, or that they last fought the same day, and that nothing is added (`whyThisRecord`), and its button is "Merge". `resultsAdded`, which only the old sum used, is gone from `server/rules/records.ts` with its test. `docs/SPEC.md` gives the new preview and rule. Tests: `tests/rules/records.test.ts` for the rule (both of the day's cases, no fights, the same day); `tests/api/merge.test.ts` rewritten for it, with the duplicate fighting last, the target fighting last with his record entered as an import enters it, and a kept result dating the record; `tests/api/fighters.test.ts` for the preview's shape; `tests/front/merge.test.ts` for the dialog's sentence, a tie included. Verified by `deno task test` (341 passed), `deno task check`, `deno fmt --check`, `deno lint` and `deno task build`. The six records are put back in the next commit. The review's items were fixed in this commit before it was made, but the second, which waits on Erez; the fixes were checked by the tests named, not read again by a second reader.

Recorded in `d635ff9`.

2026-11-28. The six records put back, in `data/boxing.db` (not in git). The database was first copied whole to `data/boxing.db.before-merge-fix-2026-11-28` with SQLite's `.backup`, while Erez's dev server was running. The records before the merges were read from a copy of `data/boxing.db` that Claude took at 19:27 that day, before Erez's seven merges, into the session's scratchpad (`link.db`, which will be cleared; so its numbers are given here). Between it and the merges other work went in (bout 902 finalised, fighters 1294–1297 and draft bout 903 added, event 238 moved to 2026-05-02), none of it touching the fourteen fighters below, so for them it is the state the merges started from. In it the targets held the "Put back to" records, there were no kept results, and the duplicates' finalised bouts were: Nasuakwa (1034) two TKO wins; Makhmudov (962) a TKO win and a loss; Mbili (1028) a TKO win; Olexandr Usyk (756) SD, SD and UD wins; Gary antuanne Russel (416) an MD win and a loss; Barboza. Jr. (1196) an SD win; Gary Russel Jr. (93) a TKO win on 2025-07-19, after 545's last fight on 2022-01-22. Each record had grown by exactly those results, checked with the rules' own arithmetic. They were written back in one transaction through `setFighterRecord`, each only if the record still held the double-counted value:

| Fighter (id) | After the merge | Put back to |
|---|---|---|
| Tenshin Nasukawa (45) | 9-0-0 (4) | 7-0-0 (2) |
| Arslanbek Makhmudov (75) | 21-3-0 (20) | 20-2-0 (19) |
| Christian Mbilli (79) | 30-0-0 (25) | 29-0-0 (24) |
| Oleksandr Usyk (109) | 27-0-0 (16) | 24-0-0 (16) |
| Gary Antuanne Russell (242) | 20-2-0 (17) | 19-1-0 (17) |
| Arnold Barboza Jr. (267) | 34-1-0 (11) | 33-1-0 (11) |

Gary Russell. Jr. (545) is left at 32-2-0 (19): there the duplicate fought last, and the sum came to the record D178 keeps. Draws and no contests were 0 throughout. Nothing else in the database was written. No code changed, so no test: this is data, and the rule that stops it happening again is the commit before.

Recorded in `d4a3f5f`.

### A no contest is not counted on the record

2026-12-05. A no contest leaves both records as they were.

- **Rules** (`server/rules/records.ts`, `recordDelta`): an outcome with no
  winner (`NC`) is a zero delta. Everything that counts a result goes through
  it: finalising and editing a card (`server/api/card.ts`), deleting a
  finalised bout and keeping or reversing its result (`server/api/bouts.ts`),
  and both imports. Deleting a finalised `NC` with keep still stores a
  zero row for each fighter, which still counts as their fight for a merge
  (D62, D178).
- **Docs**: `docs/SPEC.md` Scoring §6 says an NC moves nothing.

Tests: `tests/rules/records.test.ts`, NC is a zero delta, and a change from
`NC` to a win and back moves only the win; `tests/api/delete.test.ts`, a kept
`NC` stores a zero row. `deno task test` (397 passed) and `deno task check`
green, run by Claude 2026-12-05. Imported by Claude from Erez's 20:58 export
into a copy of the database (the real one untouched): 349 written, 746
already here, 10 rejected; McWilliams Arroyo is 21-4-0 with no no contest.

Read cold against the staged diff (`docs/reviewer.md`), two findings
under Review, both answered in this file before the commit.

Recorded in `4e74b3d`.

### A no contest is shown as ND, No Decision

2026-12-05. The result nobody won reads ND, No Decision.

- **Rules** (`server/rules/decisions.ts`): NC's label is "No Decision";
  `decisionShown` gives a code as shown, `ND` for `NC`. `server/rules/scoring.ts`
  names the code that way in "goes the distance" and "cannot have winner".
- **Front**: `front/format.ts` (the result, the record text, the fighter
  card's mark, now `ND`), `front/fighter-page.ts` (the record's figure, the
  "As witnessed" summary and squares), `front/entry.ts` and
  `front/fighter-form.ts` (the record box ND), `front/decision-form.ts`
  (the list shows `ND · No Decision`), `front/style.css` (the `.nc` square
  and mark classes are `.nd`, as the mark now gives).
- **API** (`server/api/bouts.ts`): a kept result's description ends with the
  code as shown.
- **Docs**: `docs/SPEC.md` Scoring §5 says the pages show NC as ND;
  `deno task record` compiled the decision and the plan line.

Tests: `tests/rules/decisions.test.ts` (label and `decisionShown`),
`tests/front/shell.test.ts` (result `ND 3`, record `1 ND`, mark `ND`),
`tests/front/forms.test.ts` (the ND box and its error),
`tests/api/delete.test.ts` (a kept ND's description). `deno task test` (397
passed) and `deno task check` green, run by Claude 2026-12-05.

Read cold against the staged diff (`docs/reviewer.md`): all three hold;
nothing in `front/` or `server/` still shows NC or No Contest to the user,
and `outcomeFor`'s one caller, its classes, aria-label and summary all moved
to ND.

Recorded in `e0901b0`.

### Open questions, 2026-11-03

2026-11-15. Erez answered all seven questions. Each answer is a decision above, and every box is ticked. `docs/IMPORT.md` now says that TD and T bouts and 9/9 rounds are rejected, that `RTD` and `RET` map to a TKO at 3:00 with that round scored, and that one with no score for that round is rejected. `docs/TBRB.md` states the same-day, no-limit rule. Two answers change the app, and each has a task file of its own with what to build: `tasks/retirement-is-a-tko.md` and `tasks/kept-result-is-stored.md`. The event-delete answer changes nothing, since SPEC already refuses.

The TBRB answers, here and in `tasks/tbrb-rank-across-classes.md` (D59), describe what the code already does, so only comments changed: `server/api/card.ts` (`snapshotOf`), `server/db/tbrb-snapshot.ts` (`rankAsOf`) and `server/api/events.ts` (the event delete) now cite D56, D58 and D59 instead of the open questions. SPEC §7 says the same instead of "for now". A new tier-3 test in `tests/api/weights.test.ts` pins the rank at first save: a rank in another class is unranked, an old list counts, a list dated the fight day counts, and a later list doesn't. `deno task test` 187/187, `deno task check`, `deno fmt --check` and `deno lint` clean. Nothing here needs checking in the browser. `deno task record` compiled D53–D59 into `docs/DECISIONS.md` and the two new tasks into `docs/PLAN.md`, which marks this file done. PLAN's hand-written head still lists this file among the out-of-order work; it can't be edited by hand, and a later decision about placement will replace it. The first box of `tasks/tbrb-rank-across-classes.md` is ticked; its second stays open for tasks 12 and 13.

Recorded in `abf60ac`.

### A missed weight is noted quietly

2026-11-08. `missedWeightNote` in `front/format.ts` gives the words, or ''
for a side that made weight; `front/side-head.ts` (the scorecard) and
`front/event-page.ts` (the card) both use it, so the two pages say the same
thing. In `front/style.css`, `.missed` is now the muted colour, 0.85rem and
italic, and the `--warn` and `--warn-ink` colours it used are gone, since
nothing else used them. In `front/bout-form.ts` the missed-weight fieldset
and its legend became a `div` with "Missed weight:" before the two
tickboxes, on one wrapping line; a new rule in `front/style.css` makes the
whole line, fighter names included, small and muted. The `div` keeps the
fieldset's grouping for screen readers with `role="group"` and an
`aria-label`. The form's comment says why it is one line. What is stored
and sent is unchanged.

SPEC *Front end* now says the card notes a missed weight quietly and the
scorecard notes it, where it said "marked" and "to stand out"; the bout
form's line says "on one plain line"; the fighter card (task 09) names
`missedWeightNote`. D47 records the change and what it replaced, and PLAN
lists this task.

Tested in `tests/front/shell.test.ts`: the side that missed weight gets
"(missed weight)" and the other gets nothing.

Recorded in `5beb0dc`.

### The dialogs, restyled

2026-11-20. Every dialog restyled to `docs/reference/design/DialogsScoring.dc.html`,
`DialogsData.dc.html` and `DialogsGuard.dc.html`; the dropdowns of three
options or fewer are rows of buttons.

- **Frame** (`front/dialog.ts`): `view()` renders `.dialog-head` (the
  title), `.dialog-body` (the body and the error) and `.dialog-actions`,
  whose buttons and order are unchanged. `choiceRow` is new: a `role="group"`
  of buttons, the chosen one `aria-pressed`, a press on it ignored.
- **Button rows**:
  - `front/bout-form.ts`: the corner of fighter A;
  - `front/bout-titles.ts`: who brought each title in, named by
    `plainName`;
  - `front/fighter-form.ts`: the weight unit, through the same
    `changeUnit`; the unused `getUnitDisplayName` import is gone.
- **Delete dialog** (`front/bout-delete.ts`): the reset button adds the
  class `strong`.
- **Styles** (`front/style.css`):
  - `dialog.form` joins the shared `--ds-*` rule, and `--ds-danger` is
    added.
  - The dialog look is appended as one `dialog.form` block: the sheet and
    backdrop, the three bands, labels, inputs, dropdowns, checkboxes, the
    title lines, the button rows, the body's buttons, the fighter search
    list, the preview tables, and the actions (dark main, red outlined
    delete, solid red reset, quiet Cancel).
  - The unused `dialog.deductions` rules are removed.
- **Docs**: SPEC's dialog paragraph describes the frame and the button
  rows. `deno task record` compiled this file's decisions into
  `docs/DECISIONS.md` as D103–D105 and added the task to `docs/PLAN.md`.

Tests: `tests/front/forms.test.ts` adds a test that `choiceRow` presses the
chosen option, and that a press on another picks it while a press on the
chosen one does nothing. `git diff tests` adds lines only.

Verified 2026-11-20 by Claude:
- `deno task test` (218 passed), `deno task check`, `deno fmt --check` and
  `deno lint front` all run.
- Not seen in a browser. The look and the button rows are Erez's to check,
  with the bout, fighter, event, deduction, decision, delete and merge
  dialogs each opened once.

Recorded in `2a0bd51`.

### The event card, restyled

2026-11-20. The event card at `/events/:id`, restyled to
`docs/reference/design/Event.dc.html`; and the events page's phone layout
removed (D9).

- **Page** (`front/event-page.ts`): `view()` wraps the page in
  `.event-page` and renders:
  - a head with the date and "Edit event", the location as the large `h1`,
    the counts from `cardCounts`, and "Add bout" as the dark button;
  - the card as a table with seven columns: the order, side A, "VS"
    (hidden from the screen reader), side B mirrored, the weight ·
    rounds · titles, the result, and Edit and Delete;
  - "A row opens its scorecard." under it.

  The new `side()` gives a side its corner square (`role="img"`, saying the
  corner), its name large and greyed when the other side won, and its
  record on the night with the missed-weight note. The result is
  `outcomeText` as a link, with "not final" under it, or "Score" as an
  outlined link. `load()`, `editEvent()`, `editBout()`, `deleteBout()`, the
  whole-row `open` handler and the delete dialog's names (`fighterName`) are
  unchanged.
- **Helpers** (`front/format.ts`):
  - `outcomeText` gives who won and how; `resultText` now returns it with
    "· not final" added, saying the same as before;
  - `cardCounts` counts bouts, those with no result and those with a
    result not final;
  - `plainName` gives first and last name.
- **Styles** (`front/style.css`):
  - `.event-page` joins the shared `--ds-*` rule, `.muted`,
    `.visually-hidden` and the 80rem `main`.
  - Its own rules, `ec-`, are appended.
  - The events page's phone-width block is gone.
  - The rules nothing renders any more are gone: `.subtitle`, the
    `table.card` rows, `.side`, `.corner`, and `table.list`'s `td.date`
    and `td.order`.
- **Docs**: SPEC's `/events/:id` line describes the restyled card; `deno
  task record` compiled this file's decisions into `docs/DECISIONS.md` as D88–D92
  and added the task to `docs/PLAN.md`.

Tests: `tests/front/shell.test.ts` adds `outcomeText`, `plainName` and
`cardCounts`. `git diff tests` adds lines only; the `resultText` test
passes unchanged.

Verified 2026-11-20 by Claude:
- `deno task test` (214 passed), `deno task check` and `deno fmt --check`
  all run.
- Not seen in a browser. That the row click and the dialogs behave as
  before is shown by the code path, not by a run; Erez checks it in the
  browser with 09's last box.

Recorded in `a10b673`.

### The events page, restyled

2026-11-20. The events page at `/`, restyled to
`docs/reference/design/Events.dc.html`.

- **Page** (`front/events-page.ts`): `view()` wraps the page in
  `.events-page`. It renders:
  - a head with the large "Events" title, the `watchedSince` line, and "New
    event" as the dark button;
  - the years between heavy rules (`year()`): each a button with the same
    `aria-expanded` and `toggle`, holding the year, a mark per event, "N
    events" and a chevron;
  - under an open year, an ordered list of links (`list()`), each with the
    day and month in a `time` element and the location as typed.

  `load()`, `add()` and `toggle()` are unchanged: the same `/events` load,
  the newest year open, and "New event" opening the form and then the new
  card. Loading and "No events yet." say what they said before.
- **Helpers** (`front/format.ts`): `dayAndMonth` gives the row's day and
  three-capital month from a fixed list; `watchedSince` gives "N nights
  watched since Mon YYYY" from the earliest date, and '' with no events.
- **Styles** (`front/style.css`): `.events-page` joins the shared `--ds-*`
  rule, the `.muted` colour and the 80rem `main`. Its own rules, `ep-`, are
  appended at the end: the title, the dark button, the year rows, the marks,
  the chevron and arrow drawn as two borders, the event rows with a hover
  band, and a phone layout without the marks. The shared `.group`, `.count`,
  `table.list` and `.page-head` rules are untouched, for the pages still on
  them.
- **Docs**: SPEC's `/` line describes the restyled list; `deno task record`
  compiled this file's decisions into `docs/DECISIONS.md` as D83–D87 and
  added the task to `docs/PLAN.md`.

Tests: `tests/front/shell.test.ts` adds `dayAndMonth` and `watchedSince`.
`git diff tests` adds lines only.

Verified 2026-11-20 by Claude:
- `deno task test` (212 passed), `deno task check` and `deno fmt --check`
  all run.
- Not seen in a browser. That the folding and "New event" behave as before
  is shown by the code path, not by a run; Erez checks it in the browser with
  09's last box.

Recorded in `12d4bf7`.

### The fighters page, restyled

2026-11-20. The fighters page at `/fighters`, restyled to
`docs/reference/design/Fighters.dc.html`.

- **Page** (`front/fighters-page.ts`): `view()` wraps the page in
  `.fighters-page` and renders:
  - a head with the large "Fighters" title, "N fighters, filed by last
    name", and "New fighter" as the dark button;
  - a section per letter (`letter()`): a button with the same
    `aria-expanded` and `toggle`, holding the letter large and "N fighters ·
    fold/open"; a folded letter lists its last names;
  - under an open letter, a two-column list (`list()`): each row a link to
    the fighter card named by `fighterName`, holding the last name large,
    the first name and the nickname, then the record and "Edit" and
    "Merge…".

  `load()`, `edit()`, `merge()`, `toggle()` and `sortedByName` are
  unchanged: the same `/fighters` load and sort, every letter open at first,
  and the dialogs reading the list again. Loading and "No fighters yet." are
  as before.
- **Helper** (`front/format.ts`): `fighterCount` gives "1 fighter" or "N
  fighters".
- **Styles** (`front/style.css`):
  - `.fighters-page` joins the shared `--ds-*` rule, `.muted` and the
    80rem `main`.
  - Its own rules, `fl-`, are appended.
  - `.group` and its button, `.count`, `.page-head` and `td.row-actions`
    are removed, the fighters page having been the last to use them.
- **Docs**: SPEC's `/fighters` line describes the restyled list; `deno task
  record` compiled this file's decisions into `docs/DECISIONS.md` as
  D93–D96 and added the task to `docs/PLAN.md`.

Tests: `tests/front/shell.test.ts` adds `fighterCount`. `git diff tests` adds
lines only.

Verified 2026-11-20 by Claude:
- `deno task test` (215 passed), `deno task check` and `deno fmt --check`
  all run.
- Not seen in a browser. That the folding and the three dialogs behave as
  before is shown by the code path, not by a run; Erez checks it in the
  browser with 09's last box.

Recorded in `d01dab2`.

### The scorecard, restyled

2026-11-19. The scorecard at `/bouts/:id`, restyled to
`docs/reference/design/Main.dc.html`, `Finished.dc.html` and
`Marquees.dc.html`.

- **Page** (`front/bout-page.ts`): `view()` now renders:
  - a top bar, with the crumb, then the buttons in the same words and
    order: "Save progress", "End bout" and the save line, or a "Final"
    label, "Change decision" and "Reopen scoring";
  - a hidden `h1` with both names, for the screen reader;
  - the class and rounds;
  - the two marquees with "vs" between them;
  - the result band once final;
  - the card in a scrolling box.

  The table is mirrored. `sideCells` returns a side's total, deduction and
  points cells, reversed for side B, and the round number moves into a
  middle column. The header row has the same mirrored heads, with each
  side's corner as a coloured bar over its three. The footer has the big
  totals at the outer edges.

  Every handler, every input's `data-round`/`data-side`/`aria-label`, the
  `scoring` and `next` row marks, and `focusNext` (which finds boxes by
  data attribute within the table) are unchanged. A deduction box adds
  "KD" and "FOUL" spans after `−N`. The file is 501 lines; it was 474
  before, already over the ~400 guideline, and the result band went to
  `side-head.ts` rather than add to it.
- **Marquee and result band** (`front/side-head.ts`): `sideHead` builds the
  marquee: the corner square and name, a "Champion" chip when a belt was
  brought in, the first and last name, the nickname, the belts, the missed
  weight note, and the record, TBRB rank, weight and colours from the
  snapshot. `resultBand` builds the black band: `resultText` with
  `resultLabel` as its title, each judge whose card was typed, and "My
  card" when any round has points.
- **Helpers**:
  - `deductionKinds` in `front/scorecard.ts`;
  - `weightOnTheNight` in `front/format.ts`: lbs and kg to two decimals,
    stone as "8 st 10 lb", with the ounces when there are any.
- **Styles** (`front/style.css`):
  - The scorecard's old rules are gone: `.crumb`, `table.scorecard`, the
    side head, `input.points`, `button.deduction` and `.actions`. The
    global `.assumed` colour stays, for the deduction dialog.
  - The fighter card's colours became one shared set, `--ds-*`, on
    `.fighter-card, .bout-page`; the card's own rules read the renamed
    properties.
  - New rules are scoped to `.bout-page`, and `main` widens to 80rem only
    around one.
  - The other pages' rules are untouched.
- **Docs**: SPEC's scorecard paragraph describes the mirrored card, the
  marquees, the top bar, the deduction marks and the result band.

Tests: `tests/front/scorecard.test.ts` adds `deductionKinds`, and
`tests/front/shell.test.ts` adds `weightOnTheNight`. `git diff tests` has no
removed or changed line, so the tier tests that were there before are as
they were.

Verified 2026-11-19 by Claude:
- `deno task test` (210 passed), `deno task check`, `deno fmt --check` and
  `deno lint` (only the two earlier errors in
  `.claude/hooks/check-unit.test.mjs`) all run.
- Not seen in a browser. That typing, focus, saving and End bout behave as
  before is shown by the code path, not by a run; Erez checks it in the
  browser with 09's last box.

Recorded in `3e68365`.

### A retirement is a TKO at 3:00, with its round scored

2026-11-15. The rules: `RTD` is gone from `server/rules/decisions.ts`, which leaves twelve codes; KO and TKO are the knockouts (§6). In `server/rules/scoring.ts`, `cardEnd` asks `isRetirement`: a `TKO` whose time is exactly `3:00` ends the card in its round, but that round is scored (10–9, 9–10 or 10–10), not 0–0. Every other stoppage keeps its 0–0 round, including a TKO with another time or none, and a KO at 3:00. `shapeForResult` and `validateCard` both go through `cardEnd`, so the API and the scorecard's "End bout" (`finalCard` in `front/scorecard.ts`) follow without changes of their own: a 3:00 TKO whose round is half typed or missing is refused with the usual message, and one typed in full is kept as typed.

The migration: `server/migrations/005-retirement-is-a-tko.sql` rebuilds `bout` as 004 left it, minus `'RTD'` in the decision check, turning each stored `RTD` into a `TKO` with its time set to `3:00` and its round kept. Erez's database (`data/boxing.db`, read-only query) has no RTD bout, so there is no migrated card with a 0–0 round to list. A v1 or sheet import with a 0–0 round would be rejected (D55, IMPORT.md).

The front end: the decision dropdown is built from `DECISION_TYPES`, so it no longer offers RTD. With TKO chosen, the decision dialog (`front/decision-form.ts`) says on one muted line that a corner retirement after round X is round X at 3:00, and round X is scored.

SPEC *Scoring* §4, §5 and §6 drop RTD and give the 3:00 TKO's shape, and SPEC's `round_score` row agrees. SPEC *Front end* names the dialog's line. The comments in `server/rules/decisions.ts` and `server/db/round-score.ts` say the same. IMPORT.md already said this (D55).

Tests:
- Tier 1, in `tests/rules/scoring.test.ts`: a 3:00 TKO with its round scored or even is valid; one with that round 0–0 is refused; one with rounds after it or missing before it is refused; an unscored one is valid; the shaper keeps the round. A 2:15 TKO, a TKO with no time and a KO at 3:00 keep the 0–0 round.
- `tests/rules/decisions.test.ts` and `tests/rules/records.test.ts` lose RTD.
- In `tests/front/forms.test.ts`: End bout on a 3:00 TKO refuses a half-typed round 3, then sends rounds 1–3 as typed; the API takes it, and Usyk's kos go up by one.
- In `tests/db/migrate.test.ts`: migration 005 turns an RTD into a TKO at 3:00 in round 7, with its rounds still attached; a TKO at a contracted weight and a draft come through unchanged; RTD is refused afterwards. The 004 test now migrates only to 004.

`deno task test` 190/190, `deno task check`, `deno fmt --check`, `deno lint` and `deno task build` clean. Not checked by Claude in the browser: the dialog's line, and a retirement entered and finalised there.

Recorded in `338625f`.

### The sheet's colours: knockdown or foul

2026-11-16. Erez said how he coloured the sheet: red text for a foul deduction, no colour for a knockdown. Claude read the colours from a copy of `docs/reference/boxing.numbers` (sheet *Matches*, table *Up to 12 rounds*, columns `1`–`12`) with JavaScript for Automation through `osascript`, opening Numbers. The original file was not opened or changed.

What the sheet holds:
- **Cells under 9:** 424 in all.
  - 22 have red text and 10 have blue text, in two shades, all between table rows 1647 and 1886. The table isn't in date order, so the rows give no period.
  - 392 have no text colour. 27 of these sit in rows with a green background across all 23 columns, a row highlight unrelated to deductions.
  - Every one of the 32 coloured cells is in a round whose other side has a 10.
- **Red 9s:** 15, each in a round with no 10. 14 are against a 9 and one is against an 8 (Garcia–Haney, round 7). In all 15 the other side has no colour, so each comes in under D65.
- **Other colour:**
  - One bout (row 1835, Sakaria Lukas) has a blue 8 in round 1 and a red 8 in round 7, so blue isn't another shade of red.
  - 2 red and 4 blue `x` cells sit in stopped fighters' rows.
  - One round (rows 2102–2103, round 2) has a blue 10 and a blue 9.
  - No red 9 sits in a round that has a 10.

Erez answered the two questions this raised: blue is a knockdown, and a red 9–9 imports as the red side's round. The decisions above record the scheme (D63), the way task 11 reads it (D64), and the no-10 rule (D65), which supersedes D54. `docs/IMPORT.md` says the same, with the counts and the colours file's format. The third acceptance box (no scheme) does not apply. Nothing in the app changed; the script and the importer's use of it are built and tested with task 11.

Before commit, a cold reader raised five findings, and all were fixed in the entries above:
- D63 said colour on a 9 is ignored while D65 reads red 9s. D63 now says which 9s it ignores.
- The 15-round count rested on facts not stated. The record now states the colour of every opposing cell.
- D64 named AppleScript in its title and JavaScript for Automation in its body, and pointed at counts that don't follow it once compiled. It is renamed, and it points at the counts.
- Task 11 had no colours file to read. D64 now names the file, its format, the row matching and the missing-file refusal.
- Some of Claude's additions were unmarked. They are marked now.

A second reader found that D65 pointed at a section `docs/DECISIONS.md` doesn't have; it now names the files. "Early 2024" was dropped, since the table's rows are not in date order.

Recorded in `5d2b12c`.

### A round won by the fighter who was knocked down, from the sheet

2026-12-05. A blue side in a round with no 10 reads as that side's round,
less the knockdown.

- **Import** (`server/import/sheet-card.ts`): in a round with no 10, the
  side docked from 10 is the one red side, as before, or, with no side red,
  the one blue side; its deductions' reason comes from its colour (a foul
  for red, a knockdown for blue), where every point docked from 10 was a
  foul. A red side against a blue side reads as it did. The refusal names
  D65 and D201. Rounds with a 10 are read as before.
- **Docs**: `docs/IMPORT.md`'s paragraph on a round with no 10 says what a
  blue side means there when no side is red. `deno task record` compiled D201 and added the
  task to `docs/PLAN.md`.

Tests: `tests/import/sheet.test.ts` has a D201 test: a blue 9 against a 9,
and against an 8, read as 10–9 with the knockdown on the blue side (the 8's
extra point an assumed knockdown as before); a red 9 against a blue 9 and a
blue 8 read as under D65 (a foul on the red side, the 8's point a knockdown
as marked); two blue refused; blue on a 9 in a round with a 10 a knockdown on that side
alone. The D65 test passes unchanged. `deno task test` and `deno task
check` green, run by Claude 2026-12-05. Imported by Claude from today's
export into a copy of the database: 232 written, 746 already here, 127
rejected, the same bouts as before the change, the 14 rounds with no 10
refused with the new message, since none is coloured yet.

Recorded in `14b36ec`.

### The sheet's majority draws and no decisions

2026-12-05. Two of the sheet's spellings read as the results they are.

- **Import** (`server/import/sheet-card.ts`): `ND` is in the table of
  spellings as `NC`. The judges' cards are read before the decision's code
  is settled, and an `MD` whose three cards are a draw takes the draw
  `decisionFromCards` gives (`MT` or `D`); the winner's kind and the card's
  shape then follow that code, so the existing checks (the cards agree, the
  bout went the distance) apply to it. Such an `MD` short of the distance,
  or with a stoppage cell, is refused in terms of the cell: the `MD`, the
  cards' draw, and for a short one that it is a technical draw to enter by
  hand (D53). Nothing else in the reading changed.
- **Docs**: `docs/IMPORT.md`'s "The decision" says how `ND` and `MD` are
  read (D199). `deno task record` compiled the decision, which supersedes
  D143, and added the task to `docs/PLAN.md`.

Tests: `tests/import/sheet.test.ts` has a D199 test: a majority draw typed
on one row and on both, a split of the cards read as `D`, an `MD` refused
where the cards give the other side the win, and `ND` on one row and on
both, and the refusals of a short or stopped `MD` draw beside a short `D`
and a short `MD` win, which read as before. The existing tests of `MD` as a majority decision pass unchanged.
`deno task test` (395 passed) and `deno task check` green, run by Claude
2026-12-05. Imported by Claude from today's export into a copy of the
database (the real one untouched): 210 written, 746 already here, 149
rejected; Osipov v Veselov came in as `D`, Rodriguez v Russell as `NC`, and
McDonnell v Gago is refused as a technical draw (5 of 12 rounds scored),
which is Erez's to enter by hand (D53), and the refusal says so. A second
run wrote none.

Recorded in `3753a67`.

### A no contest that ended between rounds, in the sheet

2026-12-05. A sheet no contest that ended between rounds is read.

- **Import** (`server/import/sheet-card.ts`, `sheetCard`): after the
  stoppage's cell is looked for, an `NC` with rounds scored short of the
  scheduled distance and no cell gets a 0–0 round after the last scored,
  which is its result round, with no time. Nothing else in the reading
  changed.
- **Docs**: `docs/IMPORT.md` has "A no contest between rounds" beside the
  stoppage and the retirement. `deno task record` compiled the decision
  into `docs/DECISIONS.md` and the task into `docs/PLAN.md`.

Tests: `tests/import/sheet.test.ts`, a new test reads an `NC` scored for 2
of 10 rounds on both rows, on one, and as `ND`, each as round 3, 0–0, no
time; and an `NC` with a time, one with every round scored and one with no
round scored as before, with a short `UD` and `TKO` without a cell still
refused. `deno task test` (397 passed) and `deno task check` green, run by
Claude 2026-12-05. Imported by Claude from Erez's 20:58 export into a copy
of the database (the real one untouched): 349 written, 746 already here, 10
rejected, all technical decisions (D53); Tarimo v Fleming and Arroyo v
Martinez came in as `NC`, round 3, no time. A second run wrote none.

Read cold against the staged diff (`docs/reviewer.md`): all three hold.
Every bout the new branch reads was refused before ("a NC goes the
distance"); an NC with a cell, with every round scored, with none scored or
with deductions, an `ND`, and a short `KO`/`TKO`/`DQ`/points decision read
as before. Its one note, that the Docs bullet left out the compiled
decision and plan line, is answered above.

Recorded in `72991ca`.

### A record with no decisions in the sheet

2026-12-05. The sheet's five-number records are read.

- **Import** (`server/import/sheet-fighter.ts`, `sheetRecord`): a fifth
  number is accepted and added into `nc`. Records of up to four numbers read
  as before.
- **Docs**: `docs/IMPORT.md`'s `Record` row names the five-number form.

Tests: `tests/import/sheet.test.ts`, the record test reads `7(4)-4-0-0-1`
and `37(26)-3-1-1-1` with the no decisions in `nc`, and still refuses a
six-number record. `deno task test` (396 passed) and `deno task check`
green, run by Claude 2026-12-05. Imported by Claude from Erez's 20:36 export
into a copy of the database (the real one untouched): 333 written, 746
already here, 26 rejected. Fortuna v Garcia and Stanford v Gonzalez came
in, with Fortuna at 37-3-1 and 2 no-contests, and Stanford at 7-4-0 and 1.

Recorded in `5b22978`.

### The sheet's first 240 bouts, dated

2026-12-05. The sheet's first 240 bouts are dated, and the whole sheet
imports.

- **Sheet**: Erez dated every group of the first 240 bouts in the iCloud
  copy of the Numbers sheet, and fixed by hand, row by row, the bouts the
  import rejected anywhere in the sheet (126 at the first run of the day),
  from the list Claude reported by line and reason.
- **Import**: what the sheet needed beyond its cells went in as their own
  tasks: an `MD` the cards make a draw and `ND` (D199), a round with no 10
  and one side in blue (D201), a record's fifth number (D202), a no contest
  that ended between rounds (D203); and a no contest no longer counts on a
  record (D204).

Verified by Claude 2026-12-05 from Erez's 20:58 save, exported with
`scripts/sheet-export.jxa.js` and imported into a copy of the database:
1,105 bouts read, 349 written, 746 already here, 10 rejected, every one a
technical decision that D53 leaves to Erez to enter by hand (lines 423,
453, 939, 957, 1470, 1737, 2049, 2700, 2877, 3096), and no bout is
rejected for its date. A second run wrote none. The first 240 on their own
(the export cut after line 721, imported into a fresh database holding only
v1's import): 240 read, 238 written, 0 already here, 2 rejected, the
technical decisions at lines 423 and 453. Erez then ran the same import into the real database:
349 written, 10 rejected. Left to Erez (box 3): open a few of the newly
dated fighters, such as Paul Fleming or Bruno Tarimo, and check their
cards and records against the sheet.

Read cold against the staged diff (`docs/reviewer.md`): the decisions and
commits the record names match `docs/DECISIONS.md` and the log; its one
finding, that the record gave no count for the first 240, is answered above
by the run on them alone. The run figures are Claude's and Erez's.

Recorded in `4f3ae2f`.

### The scorecard's save line, short

2026-11-20. The save line in the scorecard's bar is a word or two.

- **Helper** (`front/format.ts`): `shortStatus` gives a status line up to
  its first ";" or ":".
- **Scorecard** (`front/bout-page.ts`): the bar's status span shows
  `shortStatus(this.status())`, has the whole line as its `title`, and has
  the class `bp-status` beside its `error` or `muted`.
- **Styles** (`front/style.css`): `.bp-bar .bp-status` is 0.8rem and does
  not wrap.
- **Docs**: SPEC's scorecard line says the save line is short with the rest
  in its tooltip. `deno task record` compiled this file's decision into
  `docs/DECISIONS.md` as D110 and added the task to `docs/PLAN.md`.

Tests: `tests/front/shell.test.ts` adds a test of `shortStatus` for each
kind of status line. `git diff tests` adds lines only.

Verified 2026-11-20 by Claude:
- `deno task test` (220 passed), `deno task check` and `deno lint front`
  run.
- Not seen in a browser. The header staying one row while scoring is
  Erez's to check.

Recorded in `3f360dc`.

### The header stays at the top

2026-11-20. The header stays at the top of the window.

- **Styles** (`front/style.css`): `header.top` gains `position: sticky`,
  `top: 0`, `z-index: 10` and a white background. `html` gains
  `scroll-padding-top: 5rem`.
- **Docs**: `deno task record` compiled this file's decision into
  `docs/DECISIONS.md` as D109 and added the task to `docs/PLAN.md`. SPEC's `front/` line says the header is sticky.

Tests: `tests/front/shell.test.ts` adds a test that the header's rule is
sticky at the top with a white background and that `html` pads the scroll.
`git diff tests` adds lines only.

Verified 2026-11-20 by Claude:
- `deno task test` (219 passed) and `deno task check` run.
- Not seen in a browser. That it stays put while scoring, and that the
  focus moving down the card stops below it, are Erez's to check.

Recorded in `25a407c`.

### A stoppage is offered the round after the last one scored

2026-11-20. End bout offers a stoppage the round it was most likely
stopped in.

- **Rule** (`front/scorecard.ts`): `stoppedRound(entries, deductions,
  scheduled)` is new.
- **Scorecard** (`front/bout-page.ts`): `decide()` passes the dialog
  `offered`: the `stopped` round (`stoppedRound`) and the `typed` one
  (`lastTyped`).
- **Dialog** (`front/decision-form.ts`): its constructor's `lastScored`
  becomes `offered`, and `roundShown()` gives a stoppage the stopped round
  and a TD or T the typed one (by `ending`). A typed round and a stored
  result's round come first, as before.
- **Comment** (`front/scorecard.ts`): `lastTyped`'s says what it is used
  for now.
- **Docs**: SPEC's decision dialog line says which round a stoppage is
  offered. `deno task record` compiled this file's decision into
  `docs/DECISIONS.md` and added the task to `docs/PLAN.md`.

Tests: `tests/front/forms.test.ts` adds a test of `stoppedRound`: round 1
scored gives 2, nothing typed 1, a knockdown in round 1 with nothing typed
1, a knockdown in round 2 after round 1 scored 2, a half-typed round 3 gives
3, and every round of four scored gives 4. A second test builds the
dialog and checks `roundShown()` for KO, TKO and DQ (the stopped round), TD
and T (the typed one), UD (the last scheduled), NC (blank) and a typed
round. `git diff tests` adds lines
only; the earlier test's comment "the dialog offers round 1" beside
`lastTyped` holds for `stoppedRound` too.

Verified 2026-11-20 by Claude:
- `deno task test` (222 passed), `deno task check` and `deno lint front`
  run.
- Not seen in a browser. That End bout shows round 2 after round 1 is
  scored is Erez's to check.

Recorded in `a072790`.

### TBRB: the board's own text archive, 2012 to October 2023

2026-12-01. The board's text archive, parsed and filed through the history tool. `server/tbrb/archive.ts` (pure): `splitArchive` cuts the page into months with their titles, days (`archiveDate`; "March" gives none) and text (`monthText`, which numbers a numbered list from its `start`, and keeps a line whose entity the page parser would refuse as written, so it is refused where Erez can see it), `archiveSource` gives the address a month's filing is logged with, and `parseArchiveMonth` reads a month's text into lists, refusing with the line that stopped it (D190). `server/tbrb/parse.ts` now exports `checkBoardClasses`, `checkRanks` and `clean` for it, and `checkRanks` accepts a tie that runs on (D191). `server/api/tbrb.ts` answers `GET /archive` (502 if tbrb.org does not answer) with each month's `source`, and takes `{date, text, month, edited}` on both snapshot routes, logged with that source and `edited`, which the server takes as the page's word and the preview takes and does not use; the preview's `html` is null for a month's text. `fileLists` now takes `{source, edited}`. Migration 012 adds `tbrb_filing.edited`, with `server/db/tbrb-filing.ts`. The page `front/tbrb-history-page.ts` gains the third source: the month picker, the reason a month cannot be read, the editable text, and the month's day, filled in as a capture's is, following the source until Erez types one; it now keeps, from each read, the body that filing sends (`fileBody`), so a capture, a pasted page and a month are filed as they were read. Past the ~400-line budget, the page was split, to 384 lines: the preview's sentences are `front/tbrb-preview.ts`, the list of filings `front/tbrb-filings.ts` (which now marks a corrected month), the archive picker's labels `front/tbrb-archive.ts` (a month is filed when a filing carries its source), the date rules `front/tbrb-dates.ts` (`captureDate`, `dateFromAddress`, `dateOnSwitch`; the page's `dateFromUrl` is now `dateFilled`); `front/api.ts` re-exports `ArchiveMonthView`; the look is at the end of `front/style.css`. SPEC gives the column, the route, the body and the page; TBRB.md the archive. `tests/fixtures/tbrb/rankings-archive-2026-12-01.html` is the page as fetched that day. `tests/tbrb/archive.test.ts` covers the 133 months and their days, a month read by limit, numbered lists read from their `start` (welterweight 1 Spence, 2 Crawford, 3 Ugas in three months; a list starting at 5), the three ties that run on, 115 months readable as written, each kind of misprint refused and one read once corrected, the forms of rank and champion, and the refusals, half-written champion lines, a bare "Vacant" and a rank 0 among them; `tests/tbrb/parse.test.ts` ties that run on and lists that mix; `tests/tbrb/store.test.ts` the `edited` mark; `tests/api/tbrb.test.ts` the archive's months and their sources, a 502, a month previewed and filed, a misprinted month refused then filed corrected and logged so, and a text body without its month, or with a source, refused; `tests/front/tbrb-history.test.ts` the picker's labels and summary (a capture on a month's day not that month, a corrected month and "March" filed), the date on a change of source, and a corrected filing's line, its imports moved to the split modules. Verified by `deno task test` (387 passed), `deno task check`, `deno fmt --check` and `deno task build`. On a copy of `data/boxing.db`: migration 012 applied; `GET /api/tbrb/archive` from the live site gave 133 months, 115 readable; filing 12 December 2022 stored 17 lists, welterweight 1 Spence, 2 Crawford, 3 Ugas, and changed 22 bout ranks, and 11 February 2020 with "eavyweight" corrected stored 17 and changed 48, logged as corrected. The page has not been looked at in a browser, and `data/boxing.db` itself has had nothing filed from the archive; the last box is Erez's.

Recorded in `1045875`.

### A belt is regular or interim

2026-11-07 (D42).

Where things are:
- `server/migrations/003-title-kinds.sql` rebuilds `title` with
  `interim INTEGER NOT NULL DEFAULT 0 CHECK (interim IN (0, 1))` and
  `UNIQUE (sanctioning_body, area, weight_class_id, interim)`. It converts
  the old rows through two temporary tables (each row as it will be, and
  the id that keeps each belt), and repoints and deduplicates `bout_title`.
- `server/db/migrate.ts`: a file starting `-- migrate: rebuilds a
  referenced table` (`REBUILDS`) runs with foreign keys off around its
  transaction, checks `PRAGMA foreign_key_check` before committing, and
  turns foreign keys back on whatever happens.
- `server/db/title.ts` and `server/api/titles.ts`: the interim flag in
  place of `status`.
- `front/format.ts` `titleText`: "WBC World", "WBC Interim World", "WBC
  World Silver".
- `front/bout-form.ts`: the new-title fields (body, area with hints,
  Interim checkbox, a line that vacancy is per fight) and the holder label.
- SPEC *Data model*, IMPORT.md (v1's kinds), PLAN (this file), D42.

Tests:
- `tests/db/migrate.test.ts`, "migration 003": an old-shape database with
  Vacant, Active, Interim, Silver and a second kind of the same belt comes
  out as four titles. The IBO Vacant and Active rows become one, and a bout
  that listed both keeps its first. Every reference holds, and foreign keys
  are on again.
- "a rebuild that would leave a broken reference rolls back": nothing
  changes, and foreign keys stay on.
- `tests/api/catalog.test.ts`: regular unless said; interim is another
  title; Silver is an area; `status: 'Vacant'` is a 400.
- `tests/front/shell.test.ts`: `titleText` for the three shapes.
- The other tests that made titles now send `interim`.

`deno task test` 163/163; check, lint and fmt clean.

Run by Claude on a copy of Erez's `data/boxing.db` (scratchpad,
`deno task migrate` with `$BOXING_DB` set): "applied 3". The IBO title
became `IBO / World / 9 / interim 0`, the Carroll v Murphy bout still
lists it with holder `vacant`, `PRAGMA foreign_key_check` is empty, and
the new table definition is as above. Erez's own database is untouched
until he starts the app, which migrates it (D29).

Checked by Claude in the browser pane, serving that migrated copy:
- The event page read "IBO World (vacant)" for Carroll v Murphy.
- In Add bout, "+ New title" showed Body, Area, Interim and "Whether it is
  vacant is said per fight, by who holds it coming in, not here".
- WBC / World Silver added a title that came back on the line as "WBC
  World Silver", with the holder choice "vacant (neither is champion)".
  That title was in the copy only.

The independent reader (a read-only subagent over the staged diff; it read
`data/boxing.db` read-only, at version 2 with the one IBO title) found no
blocking bug. It found these edge cases, all fixed:
- Kinds other than the three were matched case-sensitively, so "Silver"
  and "silver" on one belt stayed two titles. Belts are now compared
  ignoring case and spacing.
- "Interim Silver" lost its interim flag.
- A blank area gave " Silver".
- A bout listing a belt's vacant row first and its named-holder row second
  kept "vacant". The row naming a holder now wins.
- `BEGIN` sat outside the `try`, so a failing `BEGIN` would have left
  foreign keys off. It is now inside, and the `finally` always runs.

New tests:
- `tests/db/migrate.test.ts` "migration 003 reads kinds as typed": any
  case, padding, "Interim Silver", a blank area, and a holder beating
  vacant.
- `tests/api/catalog.test.ts`: `interim` given as 1, "true" or null is a
  400.

`deno task test` 164/164; check, lint and fmt clean. Re-run on a fresh copy
of Erez's database: "applied 3", with the same result as above (IBO World,
regular, vacant for the Carroll fight, no broken references). Not covered
by a test: the new-title form's Interim checkbox and its wording, which
were checked in the pane.

Recorded in `4d144ec`.

### The venue's name first, the city under it

2026-11-22. The venue's name leads wherever a night's place is shown.

- **Helpers** (`front/format.ts`): `placeLines` answers `{name, where}`,
  the venue's name and its city, region and country; `venueAndCity` is
  new.
- **Pages**: `front/event-page.ts` (the title, and `.ec-place` under it),
  `front/events-page.ts` (`.ep-name` over `.ep-place`, drawn only when
  there is a place line), `front/bout-page.ts`
  (the crumb is `venueAndCity`).
- **Styles** (`front/style.css`): the classes renamed to what they now hold,
  `.ep-name`, `.ep-place` and `.ec-place`, with the same looks.
- **Docs**: SPEC's events list, event card and scorecard lines. `deno task
  record` compiled this file's decision into `docs/DECISIONS.md` as D123 and added
  the task to `docs/PLAN.md`.

Tests: `tests/front/shell.test.ts`'s place test is rewritten to this
file's decision, which supersedes the one it stated (D120): the name and
the line under it, and `venueAndCity`, for a venue with a region, one
without, one with only the country empty (two parts) and one with the city
and country empty (one part), as the migration may leave them (D118).

Verified 2026-11-22 by Claude:
- `deno task test` (238 passed), `deno task check` and `deno lint front`
  run.
- Not seen in a browser. A long venue name set large on the event card
  ("Madison Square Garden") wraps to more lines than a city did; how it
  reads is Erez's to see.

Recorded in `e8041df`.

### A venues page: every night I scored at each place, and one name for each

2026-12-07. The venues page's API; the pages are the next commit. `server/api/venues.ts`: `GET /api/venues` answers each venue with `nights`; `GET /api/venues/:id/events` the venue's events, newest first, each with its card; `GET`/`POST /api/venues/:id/merge/:targetId` the merge's preview and the merge, decided and done in one transaction (the decisions above). `server/db/venue.ts` gains `listVenuesWithNights` and `deleteVenue`, and loses `listVenues`, which nothing else read; `server/db/event.ts`'s `listEvents` takes an optional venue; `server/api/events.ts` exports `eventCard`, an event's card, which `GET /api/events/:id/bouts` and the venue's events both answer; `server/db/bout.ts` gains `moveCard`, which puts one event's bouts on another's card after its last. `docs/SPEC.md`'s API table says all of it. `tests/api/venues-page.test.ts`: the nights in the list, a venue's events and cards and its 404, a merge that moves events and deletes the duplicate, the same night at both becoming one event with the duplicate's card after the kept one's (a finalised bout moving with its records unchanged), two of the duplicate's events on one day moving and staying two, and the 400 and 404s changing nothing. The merge's box is ticked: those tests read what the requests left in the database. The review above was answered in this commit; a write from another process during a merge is not tested, as the tests run in one process, and its two lines hold by the code path. Verified by `deno task test` (414 passed, 0 failed), `deno task check` and `deno lint server front scripts tests` clean.

Recorded in `0c5d12f`.

2026-12-07. The venues pages. `front/venues-page.ts` is `/venues`, linked as "Venues" in the header (`front/index.html`, `front/app.ts`): every venue with its nights, filed by country (`byCountry`), each country folded at first, and a search that shows every match (`findVenues`, now generic over the venues it is given, with no limit here); each row opens the venue's page and has "Merge…". `front/venue-page.ts` is `/venues/:id`: the venue as the event card heads it, "Edit venue" (the venue form), "Merge…" (after a merge, the venue kept's page), and its nights newest first, each date opening its event and each bout its scorecard, with how it ended or "Not scored". `front/venue-merge-form.ts` is the merge dialog: pick the venue to keep, read what moves and which nights become one (`mergeLines`), approve, read what was done. The event card's heading opens the venue's page (`front/event-page.ts`; the decision above on the other places a venue is named). `front/api.ts` gives the wire types `VenueWithNights`, `VenueMergePreview` and `VenueEvent`; `front/format.ts` `countOf`, which `nightCount`, `venueCount` and `fighterCount` now call; `front/fold.ts` the folding heading, `foldingGroup` and `toggled`, which the fighters page's letters now use too; the look is at the end of `front/style.css`, and `.visually-hidden` now applies on `.fighters-page` (decision above). A venue not there, or merged away, reads "There is no such venue", and a merge closed with Escape reads the page again. SPEC's Front end lists both pages. `tests/front/venues.test.ts` covers the filing by country, the search's every match, the counts and `countOf`, `toggled`, and the dialog's lines before and after; the templates are not tested (SPEC Testing). Verified by `deno task test` (422 passed, 0 failed), `deno task check`, `deno lint server front scripts tests` and `deno task build`; and on a copy of `data/boxing.db` served on another port: `/venues` and `/venues/1` answer the app, `GET /api/venues` gives 227 venues and 316 nights, and merging "Manchester Arena, Manchester, England" into "…, UK" made 18 Dec 2021 one event of 12 bouts, card order 1 to 12, with `PRAGMA foreign_key_check` empty. The pages have not been looked at in a browser. For Erez, at `/venues`: the countries folded, opening one shows its venues with their nights; typing "manchester" lists every Manchester venue; a venue opens its page with its nights and bouts; "Edit venue" fixes it; "Merge…" shows what moves and which nights become one before it does it, and lands on the venue kept. The links box stays open on the decision above; the last box, the merges after the import, is his.

The review above was answered in this commit; its lines on what a page shows were checked on their code paths, and are in Erez's browser check with the rest.

Recorded in `f40a5ee`.

2026-12-08. Erez's first look at `/venues` in the browser: a country's name broke inside a word ("Australia"), a venue's city sat beside its name on some rows and under it on others, the venues seemed in no order, and Edit was only on the venue's page. `front/venues-page.ts`: `byCountry` orders each country's venues by name, then city; each row has "Edit" (`VenuesPage.edit`, the venue form, the list read again after, even on Cancel) beside "Merge…". `front/style.css`: under `.venues-page`, one venue a row with its city always under its name, and the country's name at 2.25rem with no break inside a word. SPEC's Front end says it; the decision above records it. `tests/front/venues.test.ts`: the order by name, and two venues of one name ordered by city. Box 4 is ticked on Erez's acceptance of where the venue's link is (the box says why it is not a test). Verified by `deno task test` (422 passed, 0 failed), `deno task check` and `deno lint front tests` clean, and `deno task build`; and on a copy of `data/boxing.db` served on another port, in a browser at 1440 and 800 wide: no country's name breaks inside a word (North Ireland, Northern Ireland and United Kingdom break between theirs), no row's name and city share a line or split, Australia's venues read Bankwest Stadium to Win Entertainment Centre, and a row's Edit opens "Edit venue" with that venue's four parts. For Erez: the same look at `/venues`, and Edit from a row saving a fix that shows in the list.

Recorded in `a5ea1f2`.

2026-12-08. A venue with no events can be deleted (the decision above, which supersedes D119 for such a venue only). `server/api/venues.ts`: `DELETE /api/venues/:id` answers 204 for a venue no event is held at, 409 ("the venue has n event(s); merge it into another instead") for one with events, and 404 for one not there, the count and the delete in one transaction. `front/venue-form.ts`: `deleteVenue`, a question naming the venue in one line, then the request; a refusal shows in the dialog. `front/venues-page.ts` and `front/venue-page.ts`: "Delete" on a venue with no nights only, beside Edit and Merge…; afterwards the list is read again, and the venue's page goes to `/venues` once deleted or is read again if not. SPEC's API table and Front end say it. `tests/api/venues-page.test.ts`: an empty venue deleted and a used one untouched; a venue with events refused with 409 and left with its event, and 999 and `abc` 404s. The new box is ticked on those tests and, for its "after a question", the code path. Verified by `deno task test` (424 passed, 0 failed), `deno task check` and `deno lint server front tests` clean, `deno task build`; and on a copy of `data/boxing.db` served on another port, in a browser: "Pechanga Resort Casino" (no events) shows Delete on its page and "Pechanga Arena" (4) does not; Delete asks "Pechanga Resort Casino, Temecula, CA, USA has no events. Delete it?", and approved, the page goes to `/venues` and `GET /api/venues/174` is a 404 (183 venues to 182); in Australia only "WIN Entertainment Centre" has Delete on its row, and deleting it reads the list again without it (181). The re-read after a refused delete was checked on its code path. The real database is untouched: for Erez, Delete on those two venues at `/venues`.

Recorded in `afd6700`.

### Venues: an event's place as a record of its own

2026-11-22. An event's place is a venue record, typed once.

- **Schema** (`server/migrations/007-venues.sql`, a rebuild of `event`): the
  `venue` table (name, city, region or null, country), unique on the four
  parts (`venue_place`, region compared as `''` when null); each location
  split at its commas into a venue, one per place; `event` rebuilt with
  `venue_id` in place of `location`, and an index on it.
- **Database** (`server/db/venue.ts`, new): insert, get, list by country,
  city and name, update. `server/db/event.ts`:
  `EventFields` is `{date, venue_id}`.
- **API** (`server/api/venues.ts`, new, mounted at `/api/venues` in
  `server/api/app.ts`): list, add, get, edit; an empty region is null; an
  edit is checked as the venue will stand, so no part is left empty.
  `server/api/events.ts`: the schema takes `venue_id`; every answer is
  `eventView`, the event with its `venue`; `EventView` is exported for the
  front.
- **Front**:
  - `front/api.ts`: `Event` is the server's `EventView`; `Venue` is
    exported.
  - `front/format.ts`: `placeLines` and `venueText`.
  - `front/entry.ts`: `findVenues`, by every word in any part.
  - `front/event-form.ts`: the venue found by search, arrows and Enter or
    a click to choose, Enter with no match or "New venue" to add; a chosen
    venue shown with "change" and "edit venue"; the venues loaded when the
    dialog opens; a dirty check.
  - `front/venue-form.ts`, new: a venue's four boxes, adding or fixing,
    with a dirty check.
  - `front/events-page.ts`, `front/event-page.ts`: the city large and the
    venue line under it; the event page reads again after the event form
    closes, saved or not. `front/bout-page.ts`: the crumb names the city,
    the whole place its tooltip.
  - `front/style.css`: `.ep-where` holds `.ep-city` and `.ep-venue`;
    `.ec-venue` under the event card's title.
- **Docs**: `docs/reference/design/README.md`'s events-list open choice no
  longer says the API answers a location. SPEC's data model (`event`, `venue`), API (`/api/events`,
  `/api/venues`), the events list and event card lines, and the forms
  paragraph; `docs/IMPORT.md` gains "Places: venues", how steps 10 and 11
  write venues, leaving the sheet's US states to task 11. `deno task
  record` compiled this file's new decisions into `docs/DECISIONS.md`
  as D118–D122 and added the task's status to `docs/PLAN.md`.

Tests:
- New: `tests/db/migrate.test.ts` runs migration 007 over seven locations
  (three, four and five parts, spacing, a place typed twice, two parts and
  one) and checks each event's venue, the count, the bout still on its
  event, the foreign keys, and that `location` is gone;
  a second migration test runs eight locations with empty parts or none,
  one under a bout, and checks each event keeps its id and a named venue;
  `tests/api/venues.test.ts` (adding and listing, the required parts and a
  409 for a place twice, a fix shown on the event, an event moved to
  another venue and a missing one refused, a half-empty venue fixed whole); `tests/front/shell.test.ts`
  (`placeLines`, `venueText`); `tests/front/forms.test.ts` (`findVenues`).
- Changed with the contract, which D117 supersedes: every test that made an
  event with a `location` string now makes a venue first and passes its
  id: `tests/helpers/api.ts` (`venueId`, used by `usykFury`),
  `tests/api/merge.test.ts`, `tests/api/fighters.test.ts`,
  `tests/db/tables.test.ts`, `tests/db/migrate.test.ts` (and `venue` in its
  list of tables). Their assertions are unchanged.
  `tests/api/events.test.ts` states the new contract: the event answers
  with its venue, and a missing venue, a `location` string or an unknown
  venue is refused.

Verified 2026-11-22 by Claude:
- `deno task test` (238 passed), `deno task check`, `deno lint front` and
  `deno fmt --check` run.
- Migration 007 run on a copy of Erez's dev database with six awkward
  locations added, and the eight edge cases on an empty database: each
  split as the tests state, every event kept, the O2 typed twice one
  venue, `PRAGMA foreign_key_check` clean. Erez's own database is
  untouched; the chamber applies the migration when it next opens it.
- Not seen in a browser. Adding an event with a new venue, choosing an
  existing one, fixing a venue, and the events list, event card and crumb
  are Erez's to check.

Recorded in `db9dc12`.


