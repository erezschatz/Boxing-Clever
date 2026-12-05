# A no contest is not counted on the record

## Context

Erez, 2026-12-05, of two sheet no contests that ended between rounds after
an accidental headbutt: "the match is not counted on the record as it ended
before the 4th". Asked whether a no contest should leave the fighters'
records unchanged, he answered: "Don't count NCs".

SPEC Scoring §6 had a finalised `NC` add one to both fighters' `nc`.

**Promise.** A no contest leaves both fighters' records as they were.

**Acceptance.**
- [x] Finalising a bout as `NC` moves neither record; changing a finalised `NC` to a win counts the win only, and changing a win to `NC` takes the win off only (test)
- [x] Deleting a finalised `NC` with its result kept adds nothing to either fighter (a zero kept row, test)
- [x] Imported into a copy of the database from Erez's 20:58 sheet export: McWilliams Arroyo's record carries no no contest from Arroyo v Martinez
- [x] `deno task test` and `deno task check` run green by Claude
- [ ] Erez: finalise a bout as `NC` in the scorecard, then open both fighters' pages → their records are what they were before

## Decisions

### 2026-12-05 · A no contest moves neither record

**Decision** — A finalised `NC` adds nothing to either fighter's record
(SPEC Scoring §6, which said both `nc`+1). The `nc` figure stays in the
record, for the records v1 and the sheet brought in as written, and is
shown where it is not 0. Bouts already finalised as `NC` are not
recounted: the one in the database today (bout 327, Ivan Alvarez v Quinton
Randall) left Alvarez at 1 no contest, which Erez corrects on his page if he
wants it gone. This supersedes D199 in part, as D55 did D20 and D22: it amends D199's "the record counts it as a no contest"
for the sheet's `ND`: it is still read as `NC`, and so moves neither record;
D199's other readings stand, and so does D202's fifth figure, added into
`nc` as written. A finalised `NC` deleted with its result kept still stores
one kept row per fighter, every count 0, with the opponent and the date: it
was a fight, so the two still cannot be merged (D62) and its date is still
their last fought for a merge (D178).
**Rejected** — Counting only no contests that ended before the 4th round:
the app does not record why a bout was a no contest, and Erez's answer was
for every one. Dropping the `nc` figure from the record: the imports carry
it as each record was written on the night (D202). A migration that takes
the old `NC`'s one off: one fighter, which a correction on his page does.
**Why** — Erez: "Don't count NCs".
Supersedes: D199

## Review · 2026-12-05

Read cold by an Explore subagent. It found acceptance box 1 to hold from
`server/api/card.ts` (a zero `recordChange` skips the write, NC↔win moves
only the win), box 2 to hold for the counts, every other caller unaffected
(v1's import takes 0 off for an `NC`; the front only shows `nc`), and no
schema change or dependency.

### A kept NC still stores a row for each fighter, and neither the task record nor its decision mentions it

**Found** — `server/api/bouts.ts`, `DELETE /:id?records=keep`: an `NC` still
writes one `record_adjustment` row per fighter, all counts 0, with the fight
and date; it still blocks a merge of the two (D62) and dates their last
fight (D178). The record said only "a kept `NC` keeps nothing".

**Done when**

- [x] Delete a finalised `NC` with keep → each fighter has exactly one kept row, all five counts 0, with the fight and its date, and neither record moves
- [x] Merge two fighters whose only meeting was a kept `NC` → refused, because they fought each other (D62)
- [x] Merge preview for a fighter whose latest fight is a kept `NC` → that date is their last fought (D178), and the row is counted in `kept_results`
- [x] Delete a finalised UD, KO or D with keep → stores what it added, as before
- [x] The task file read for a kept `NC` → What was done and Decisions say it stores a zero row and still counts as a fight for D62 and D178

**Not asked** — Dropping the zero row, or changing D62 or D178.

### D199 still says the record counts a sheet `ND` as a no contest

**Found** — `docs/DECISIONS.md` D199 says an `ND` "is `NC`: nobody won, and
the record counts it as a no contest"; the new decision named only SPEC §6.

**Done when**

- [x] `docs/DECISIONS.md` → the new decision names D199's "the record counts it as a no contest" as amended: an `ND` is read as `NC` and moves neither record
- [x] D199's other readings (`MD` as a majority draw, `ND` as `NC`) and D202's fifth figure added into `nc` → unchanged

**Not asked** — Rewriting D199 or D202 in place, or changing how the sheet reads `ND`.

Answered before the commit: the zero kept row is kept, as the reader found
it, and the decision and the record now say so and why; the decision is
marked as superseding D199 in part, as D55 did D20 and D22, and says which
of D199's readings stand. The first finding's first four lines are the code
as the reader found it, unchanged by this commit; the delete test asserts
the zero row.

## What was done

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

Reviewed by: Explore subagent (cold read, docs/reviewer.md), 2026-12-05
