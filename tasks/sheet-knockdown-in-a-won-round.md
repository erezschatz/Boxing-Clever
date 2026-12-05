# A round won by the fighter who was knocked down, from the sheet

## Context

Erez, 2026-12-05, about the sheet's rounds scored 9–9 that the import
rejects as saying no one won them (D65): "As for the 9-9's I believe those
are "A won the round but B scored a knockdown", so it's a 10-10 round with
a point deduction. I can just add a color to the one that got the KD if
that helps."

D65 reads a round with no 10 only when one side's cell is red: that side
won it and was docked for a foul. Blue, a knockdown as Erez marked it
(D63), counts only in a round with a 10. In today's export 14 rounds have
no 10 and no colour, five of them among the sheet's first 240 bouts.

**Promise.** A round I gave to a fighter who was knocked down in it comes
in as theirs, less the knockdown, once I mark which one it was.

**Acceptance.**
- [x] A round with no 10, no side red and exactly one side's cell in blue is that side's: points 10, less one knockdown per point below 10; the other side 9 as before (test)
- [x] Red reads as D65 does, a blue other side included (the red side's round less a foul, the blue side's points below 9 knockdowns); neither side coloured, both red or both blue is still refused, the message naming D65 and D201 (tests)
- [x] Blue on a 9 in a round with a 10 is still a knockdown on that side alone (test)
- [x] Imported by Claude into a copy of the database from today's export: the same bouts written and rejected as before the change (no such round is blue yet)
- [x] `deno task test` and `deno task check` run green by Claude
- [ ] Erez: the 9 of the fighter who was knocked down coloured blue in the 14 rounds listed to him (or the round fixed otherwise), and the bouts come in on the next run

## Decisions

### 2026-12-05 · A round with no 10 and one side in blue is that side's, less a knockdown

**Decision** — In a sheet round with no 10, exactly one side's cell in blue text means that side won the round and was knocked down in it: points 10, less one knockdown deduction per point below 10. The other side is read as before (9, less its own deductions). Erez colours the knocked-down fighter's cell blue where he means this. Red decides where a side is red, as D65 has it, a blue other side included; a round with neither side coloured, both red or both blue is still refused.
**Rejected** — Erez colouring those cells red: D65 would read them as fouls, the wrong reason on the scorecard. Reading every uncoloured 9–9 as a knockdown on someone: the sheet does not say on whom, and so not who won the round. A colour of its own for this case: blue already means a knockdown to the import (D63), and this is one.
**Why** — Erez: "A won the round but B scored a knockdown". The app keeps that round as 10–9 with a knockdown deducted from the winner, which is what a blue 9 against a 9 says, once the sheet says which side.

## Review · 2026-12-05

Read cold by an Explore subagent against the staged diff and this file
(`docs/reviewer.md`). It found the new reading cannot pick up a stray
colour (the colours file holds only red and blue, keyed by the row's own
line; a no-10 round holds only 9s and below), rounds with a 10 read as
before, and the reason on each side is right. It found one fault.

### A red side against a blue side in a round with no 10 read before and was refused by the draft

**Found** — `server/import/sheet-card.ts`, the round loop: the draft made
every coloured side the docked one, so a red 9 against a blue 9 or 8,
which D65 read as the red side's round (and the blue side's knockdowns),
became two docked sides and was refused, while the record called it
"still refused".

**Done when**

- [x] A round with no 10, red 9 against an uncoloured 9 or 8 → 10–9 to the red side, one foul on it, and the 8's extra point an assumed knockdown, as before
- [x] A round with no 10, blue 9 against an uncoloured 9 or 8 → 10–9 to the blue side, one knockdown on it with no note, and the 8's extra point an assumed knockdown
- [x] A round with no 10, neither side coloured, both red, or both blue → refused
- [x] A round with a 10, any colour on either side → read exactly as at HEAD
- [x] A round with no 10, red 9 against blue 9 or blue 8 → 10–9 to the red side, one foul on it, and the blue 8's extra point a knockdown with no note, as at HEAD
- [x] The task's Decision, D201 and `docs/IMPORT.md` read against the code → each says a red side decides over a blue one

**Not asked** — A new colour, or any change to how a round with a 10 is
read.

Its first two lines asked that red against blue be refused, with D65 marked
partly superseded. Answered the other way, before the commit, so that no
reading changes: red decides where a side is red, as at HEAD, and blue is
asked only when no side is red. A red 9 against a blue 9 or 8 reads as
D65 did (test), and D65 is not superseded. The task's Decision, the
acceptance boxes, `docs/IMPORT.md` and this record say so.

## What was done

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

Reviewed by: Explore subagent (cold read, docs/reviewer.md), 2026-12-05
