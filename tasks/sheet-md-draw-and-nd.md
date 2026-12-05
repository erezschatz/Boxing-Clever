# The sheet's majority draws and no decisions

## Context

Erez, 2026-12-05, going over the bouts the sheet's import still rejects
among the 240 he has dated ([sheet-undated-bouts](sheet-undated-bouts.md)):
"ND is a No Decision, it's a known (No) Decision. and "MD, but the judges'
cards say a draw" - MD is a Majority Draw, The judges has two draws and one
46-50, that's a Majority Draw. See about those, I'll do the rest."

D143 rejected `ND` as a spelling outside the import's table, and said the
sheet does not tell a majority draw apart. In the sheet as exported today,
three bouts among the 240 meet this: McDonnell v Gago (line 422, `MD`,
cards 50–46, 48–48, 48–48), Osipov v Veselov (line 689, `MD` on both rows,
cards 74–78, 78–74, 76–76) and Rodriguez v Russell (line 677, `ND` on both
rows, no round scored).

**Promise.** A majority draw and a no decision, as I write them in the
sheet, come into the app as a draw and a no contest.

**Acceptance.**
- [x] `MD` whose three judges' totals are a draw is that draw: two even and one won is `MT`, one each way and one even is `D`; on one row or on both (test)
- [x] `MD` with no judges' totals, or totals that give a side the win, reads as before: a majority decision, settled by the cards when it is typed on both rows, refused when the cards give the other side the win (tests)
- [x] `ND` is `NC`, winner none, on one row or on both (test)
- [x] Imported into a copy of the database from today's export: Osipov v Veselov is a `D`, Rodriguez v Russell an `NC`; McDonnell v Gago is still refused, now because it is a draw with 5 of 12 rounds scored, a technical draw that D53 leaves for Erez to enter by hand
- [x] `deno task test` and `deno task check` run green by Claude

## Decisions

### 2026-12-05 · The sheet's MD is a majority draw where the judges' cards are a draw; ND is a no contest (supersedes D143)

**Decision** — D143 stands but for two readings. `MD` in the `Decision` column is how Erez writes a majority draw as well as a majority decision: where the bout's three judges' totals are a draw, it is the draw they give (`MT` for two even and one won, `D` for one each way and one even), and a majority decision otherwise. `ND`, no decision, is `NC`: nobody won, and the record counts it as a no contest. The rest of D143 is unchanged: `3` and `0` are a unanimous decision for the 3; other digits, a bout with no decision, and other spellings (`KBO`, ``Z`che``) are rejected; `D` and `DRAW` are `D`. Erez: "ND is a No Decision, it's a known (No) Decision. … MD is a Majority Draw".
**Rejected** — A decision type `ND` of its own in the app: its record counts it as a no contest's would, and a new code reaches the rules, the scorecard and every page that names a result, for one bout. Reading `MD` with no judges' cards as a draw: those cards are what tell the two apart, and without them a winner's row says it was won. Turning a `D` or `DRAW` whose cards are a majority draw into `MT`: not asked, and the bouts already in stay as they are.
**Why** — Both are spellings Erez uses for results the app already has. The judges' cards, which the import already checks against the Decision cell, are what say which `MD` was meant, so nothing is guessed.
Supersedes: D143

## Review · 2026-12-05

Read cold by an Explore subagent against the staged diff and this file
(`docs/reviewer.md`). It found that no bout read before as a majority
decision reads differently now: the new reading needs the three cards to be
a draw, and every such `MD` was refused before. It found one fault.

### A majority draw refused for missing rounds named `MT`, not the `MD` typed, and not D53

**Found** — `server/import/sheet-card.ts`: once an `MD` had become `MT` or
`D`, a later refusal named the new code. McDonnell v Gago (5 of 12 rounds,
cards 50–46, 48–48, 48–48) was refused with "a MT goes the distance: score
all 12 rounds", although the record said it was refused as a technical
draw for D53.

**Done when**

- [x] `MD` (on one row or both), cards a majority draw, fewer rounds scored than scheduled → refused with a message that names the cell's `MD`, the draw the cards give, and that it is entered by hand with its last round scored (D53)
- [x] The same with cards of one each way and one even → the same message, naming `D`
- [x] `MD` read as a draw, with a stoppage cell in a round → refused with a message that names the cell's `MD` and the cards' draw
- [x] `MD` read as a draw, every round scored, no stoppage → still a `MT` or `D`, winner `draw`, as now
- [x] `MD` with cards that give a side the win, or no full set of cards, rounds missing → still "a MD goes the distance: score all N rounds", as now
- [x] `D` or `DRAW` with rounds missing → still "a D goes the distance: …", as now

**Not asked** — Taking a short majority draw in as a technical draw (`T`);
any change to a `D`/`DRAW` whose cards make a majority draw.

Answered before the commit: an `MD` the cards made a draw is refused,
before the card's rules are asked, with "the Decision cell says MD and the
judges' cards a MT, with 5 of 12 rounds scored: a technical draw, to enter
by hand with its last round scored (D53)", or "…, with a stoppage in round
N"; each line above is a case in the D199 test, and the rerun gives Gago
that message. The reader confirmed the other boxes from the code and the
import tests; the run into a copy and the whole suite are Claude's, below.

## What was done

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

Reviewed by: Explore subagent (cold read, docs/reviewer.md), 2026-12-05
