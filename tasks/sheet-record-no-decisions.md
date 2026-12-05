# A record with no decisions in the sheet

## Context

Erez, 2026-12-05, going over the bouts the sheet's import still rejects
([sheet-undated-bouts](sheet-undated-bouts.md)): "1656, 2604 that's
W(KO)-L-D-ND." Fortuna v Garcia (line 1656, Javier Fortuna
`37(26)-3-1-1-1`) and Stanford v Gonzalez (line 2604, Charles Stanford
`7(4)-4-0-0-1`) were refused because a record of five numbers was not read.

**Promise.** A record written with its no decisions after the no-contests
comes in, with the no decisions counted as no-contests.

**Acceptance.**
- [x] `W(KO)-L-D-NC-ND` is read, its last two numbers added into the no-contests; four numbers or fewer read as before; six numbers are refused (test)
- [x] Imported into a copy of the database from Erez's 20:36 export: Fortuna is 37(26)-3-1 with 2 no-contests, Stanford 7(4)-4-0 with 1
- [x] `deno task test` and `deno task check` run green by Claude

## Decisions

### 2026-12-05 · A record's fifth number is no decisions, counted with the no-contests

**Decision** — The sheet's record may carry a fifth number after the
no-contests: the fighter's no decisions. It is added into the record's
no-contests, as D199 counts a bout's `ND` as a no contest.
**Rejected** — A no-decisions count of its own in the record: a new column
and a fifth figure on every page that shows a record, for two rows. Asking
Erez to fold the two numbers into one in the sheet: the sheet says what was
written on the night, and the import already reads the sheet's other
spellings.
**Why** — The app has one kind of bout nobody won; a no decision is that
kind (D199), so the record that counts them counts both.

## Review · 2026-12-05

Read cold by an Explore subagent against the staged diff and this file
(`docs/reviewer.md`). It found the record matches the diff, no schema change
or dependency, and `sheetRecord`'s one caller (`server/import/sheet.ts`) now
also takes a five-number row for a new fighter's record and for the
record-on-the-night of a bout already in, both what the decision above says.
Acceptance box 1 it found to hold from the code; boxes 2 and 3 are runs,
Claude's below. One finding:

### IMPORT.md's Record row still counts the five-number records as unread

**Found** — `docs/IMPORT.md`, the `Record` row named the five-number form
but still said "3 that are none of these"; two of the three are that form.

**Done when**

- [x] `docs/IMPORT.md`'s `Record` row → it says 1 record is none of these forms (`19(1)2-3`), and the two five-number records are counted under `W(KO)-L-D-NC-ND`
- [x] The rest of that row (the four-, three- and two-number forms, the 109 rows with no bracket of which 93 start `0-…`, and the 4 blank) → unchanged

**Not asked** — Re-measuring the rest of the layout table against Erez's
20:36 export, or changing the date the table says it was measured on.

Answered before the commit: the row now reads "4 blank, 1 that is none of
these (`19(1)2-3`)", the rest of it as it was.

## What was done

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

Reviewed by: Explore subagent (cold read, docs/reviewer.md), 2026-12-05
