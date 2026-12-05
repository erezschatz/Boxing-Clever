# A no contest that ended between rounds, in the sheet

## Context

Erez, 2026-12-05, of Tarimo v Fleming (sheet line 81) and Arroyo v Martinez
(line 741), each `NC` with rounds 1 and 2 scored and then `x`, refused as
"a NC goes the distance": "the boxer couldn't continue and it was an
accidental headbutt, so there's no time, it's not a RTD, a No Contest".
There is no time or marker to put in a cell: the bout ended between rounds.

**Promise.** A no contest that ended between rounds comes in as I wrote it
in the sheet, without a time I don't have.

**Acceptance.**
- [x] `NC` (or `ND`) with rounds scored, then `x`, and no cell: the rounds as scored, the next round 0–0, result round that round, no time, on one row or both (test)
- [x] `NC` with a time in a round, `NC` with every round scored, `NC` with no round scored: read as before; a `UD` or `TKO` with rounds missing and no cell is still refused (test)
- [x] Imported into a copy of the database from Erez's 20:58 export: both bouts come in as `NC` in round 3 with no time
- [x] `deno task test` and `deno task check` run green by Claude

## Decisions

### 2026-12-05 · A sheet NC scored part of the way with no cell ended between rounds: in the next round, 0–0, no time

**Decision** — In the sheet's import, an `NC` whose rows have rounds scored,
then `x`, and no time or marker, ended between rounds: its result round is
the one after the last scored, stored 0–0 with no time, as SPEC Scoring §4
stores any stoppage round. Only a no contest is read so; a `KO`, `TKO` or
`DQ` without a cell is still refused.
**Rejected** — Asking Erez to type `TKO` in the round cell: there was no
TKO, and the cell would say what did not happen. A marker of its own (`NC`
in the cell): a spelling to learn for two bouts, when the `x` already says
the bout stopped there. The result in round 2 at 3:00, as D55 enters a
retirement: SPEC §4 makes a no contest's round before the last scheduled
the 0–0 stoppage round, so round 2 would lose its scores, and changing that
rule reaches the scorecard for two imported bouts.
**Why** — A no contest has no winner whose row could carry a cell, and one
that ended between rounds has no time to give; the `x` after the last
scored round is all the sheet can say, and it says it.

## What was done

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

Reviewed by: Explore subagent (cold read, docs/reviewer.md), 2026-12-05
