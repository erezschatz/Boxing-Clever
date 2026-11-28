# A merge keeps the record of the one who fought last

## Context

Erez, 2026-11-28, after merging seven fighters entered twice under two spellings, asked how the merged record is counted. Claude found that six of the seven came out too high: a merge added the duplicate's finalised fights to the target's record (D31, D61), but each copy's record was already a whole career as of its own last fight, so when the target had fought last it already counted the duplicate's fights, and they were counted twice. Erez, the same day, to "Should a merge keep the newer fighter's record, and should I fix the six?": "Yes, change and fix".

**Promise.** Merging two copies of one fighter leaves his record as it is after his latest fight, counted once.

**Acceptance.**
- [x] Claude: a merge ends with the record of whichever copy fought last (a finalised bout or a kept result), and adds nothing; the preview says whose and why
- [x] Claude: the six records the merges of 2026-11-28 counted twice are put back, with the database copied aside first
- [ ] Erez: a merge seen in the browser, its dialog saying whose record is kept

## Decisions

### 2026-11-28 · A merge keeps the record of whichever copy fought last, and adds nothing (supersedes D28 and D31 in part)

**Decision** — Merging a duplicate into a target leaves the target with the stored record of whichever of the two fought last, where a fight is a finalised bout or a kept result of a deleted one (D57), dated by its event. That record already counts every fight of the other copy, which all came before it, so nothing is added. A copy with no such fight loses to one with one; with none on either side, or both last fighting the same day, the target's record stands. The preview gives each copy's last fight (`last_fought`) and whose record is kept (`record_from`); the dialog says it in a sentence and its button is "Merge". What this replaces is only the record a merge leaves: D28's "leaves the target's record as it was" and D31's sum of the duplicate's results, and D61 whole. The rest of D31 stands: the approval is still `?records=add`, a merge without it is `409` with the preview, the answer is the preview carried out, and D31's guarded bout delete is untouched. The kept results' rows still move to the target, as D57 and D62 have them; D61's reason for adding their results, a recompute agreeing with the stored record, does not apply while the record is a typed-in career rather than one rebuilt from bouts.

The rule rests on a stored record being the career as of that copy's last fight, which the imports make it and which a fighter typed in with his record as it stands also is. It can count a fight too few in one case: the copy that fought last had its record typed in before a fight the other copy then had scored in the app, so finalise moved only the other copy's record. The app does not keep when a record was typed, so it cannot tell that case from an import's; the preview shows both records and both last fights, and the fighter's Edit corrects the record after. Erez to say whether that is good enough (asked 2026-11-28).
**Rejected** — Adding the dropped copy's app-scored fights that came after the keeper's record was typed, which needs a date the app does not store; D31's and D61's sum, target plus the duplicate's results, which counted six of the seven merges of 2026-11-28 twice; the larger of the two records, which a later loss or draw would make wrong; a choice in the dialog between keeping and adding, which puts the arithmetic back on Erez each time.
**Why** — Erez, 2026-11-28: "Yes, change and fix", to Claude's reading that a fighter's stored record is cumulative, so the copy that fought last holds the other's fights already. It is right on all seven of that day's merges: six where the target fought last and one, Gary Russell Jr., where the duplicate did.
Supersedes: D61

### 2026-11-28 · A fight a merge misses in the rare case is put right by hand

**Decision** — D178 stands as it is for the one case it can get wrong (the copy that fought last had its record typed in before a fight the other copy then had scored in the app). The merge preview shows both records and both last fights; if the merged record misses a fight, Erez corrects it with the fighter's Edit. The review's two open lines on that case are answered by this, not by a change to the merge.
**Rejected** — Storing when each record was typed in, so the merge could add such fights itself; a choice in the merge dialog (rejected in D178).
**Why** — Erez, 2026-11-28, asked whether fixing it by hand is good enough: "Good enough". The case needs a duplicate entered with a stale record and then scored in the app, which the imports did not make and the fighter form's duplicate check (D43) makes rare.

## Review · 2026-11-28

Read cold by a read-only subagent against the staged diff and this file, per `docs/reviewer.md`. It found the ticked acceptance box held on the code path (checked by experiment: a target's kept result dating the record, a duplicate with only a draft, neither fighting, one day) and the record matching the diff but for the omissions below. Its items, as it gave them; ticked where the fix holds.

### "Supersedes: D31" also retires the guarded delete's rules, and D28's merge clause is not named

**Found** — `docs/DECISIONS.md`: D178 superseded D31 and D61 whole, but D31 also holds the guarded bout delete's preview and answers, cited across the code; D28's merge clause ("leaves the target's record as it was") contradicts D178 and was not named.

**Done when**

- [x] The guarded bout delete's preview, approval and answers → rest on a decision that is not superseded.
- [x] A merge's record → governed only by D178, with no live decision (D28, D31 or D61) saying it keeps the target's record or adds results.
- [x] D31's merge approval (`?records=add`, the `409` with the preview, the preview as the answer) and D61's moving of the adjustment rows → still in force, by D178 or by a decision it names.
- [x] The bout delete's behaviour → unchanged.

**Not asked** — No change to the delete's behaviour, and no edit to entries above the marker in DECISIONS.md (they are not hand-edited).

D178's `Supersedes:` line names D61 alone; its title and text say it supersedes D28 and D31 in part, name what of D31 stands, and name D57 and D62 for the rows' moving.

### Fought last is taken to mean the record counts the other copy's fights, which fails for fights scored on that copy in the app

**Found** — `mergedRecord` assumes the copy that fought last counts every fight of the other. True for an imported career; false when the other copy's fight was finalised in the app after the keeper's record was typed, which the staged test "the target fought last" set up (both typed 21-0), leaving the 2023 fight counted zero times.

**Done when**

- [x] A merge where the dropped copy's fights are already counted in the kept record (an imported career, as on 2026-11-28) → nothing added, as now.
- [ ] A merge where the dropped copy has a fight finalised in the app that the kept record does not count → that result appears in the merged record once, or the preview says the merged record does not count it.
- [ ] A merged bout deleted later with `?records=reverse` → takes off only a result the merged record counts.
- [x] A merge where the dropped copy has only draft bouts, or no bouts → unchanged.

**Not asked** — No change to the rule without Erez's ruling. Do not reintroduce D31's sum, and no choice in the dialog (both rejected in D178).

Not fixed: it needs a ruling. D178 now states the case and that the preview shows both records and last fights, for Erez to say whether that is enough. The test was set up as that case; it now enters the target's record as an import does, his career after the duplicate's fight (`tests/api/merge.test.ts`).

### The dialog says one copy "fought last" on a tie, and "finalised" where kept results also count

**Found** — `front/merge-form.ts`, `whyThisRecord`: on a same-day tie it said one copy fought last; with no fight it said "no finalised fight", though a kept result counts.

**Done when**

- [x] Both copies last fought on the same day → the line says they last fought the same day and the target's record stands.
- [x] Neither copy has a finalised bout or a kept result → the line says neither has a fight counted in its record.
- [x] One copy fought strictly later → the line is unchanged.

**Not asked** — No new fields in the preview.

### `resultsAdded` is left with no caller, and the record does not say so

**Found** — `server/rules/records.ts`: `resultsAdded`, whose comment described D31's sum, was now called only by its test.

**Done when**

- [x] Each export of server/rules/records.ts → used outside its own test, and none carries a comment describing D31's merge sum.
- [x] `applyDelta`, `recordDelta` and `recordChange` → callers unchanged.

**Not asked** — No change to finalise's or the delete's arithmetic.

### `lastFinalisedDate` was inserted between `listBoutsForFighter` and its comment

**Found** — `server/db/bout.ts`: `listBoutsForFighter`'s comment headed the new function.

**Done when**

- [x] `lastFinalisedDate` and `listBoutsForFighter` → each under its own comment.

**Not asked** — Nothing else in bout.ts.

This item's line, and the first of the item before, are put in the gate's "case → outcome" form; the reader wrote them as sentences.

## What was done

2026-11-28. The rule. `mergedRecord` in `server/rules/records.ts`, pure, picks the record of the copy that fought last (the decision above). `server/api/fighters.ts`'s merge plan dates each copy's last fight from its finalised bouts (`lastFinalisedDate`, new in `server/db/bout.ts`) and its kept results, and the preview now carries `duplicate.record`, both `last_fought` dates and `record_from` in place of `duplicate.record_dropped`; the merge writes that record as before. `front/merge-form.ts` shows the duplicate's record as kept or dropped, says who fought last, or that they last fought the same day, and that nothing is added (`whyThisRecord`), and its button is "Merge". `resultsAdded`, which only the old sum used, is gone from `server/rules/records.ts` with its test. `docs/SPEC.md` gives the new preview and rule. Tests: `tests/rules/records.test.ts` for the rule (both of the day's cases, no fights, the same day); `tests/api/merge.test.ts` rewritten for it, with the duplicate fighting last, the target fighting last with his record entered as an import enters it, and a kept result dating the record; `tests/api/fighters.test.ts` for the preview's shape; `tests/front/merge.test.ts` for the dialog's sentence, a tie included. Verified by `deno task test` (341 passed), `deno task check`, `deno fmt --check`, `deno lint` and `deno task build`. The six records are put back in the next commit. The review's items were fixed in this commit before it was made, but the second, which waits on Erez; the fixes were checked by the tests named, not read again by a second reader.

Reviewed by: read-only Explore subagent, a cold read per `docs/reviewer.md` of the staged diff, 2026-11-28; its findings are the review above

## Review · 2026-11-28

The data fix, read cold by a read-only subagent against the record above and the databases (each opened read-only): the six rows hold the values put back, the backup holds the values before, the morning-of copy plus each duplicate's results gives the values after, 545 is right as left, and the fighter table differs from the backup in those six rows only, every other table row for row the same. Its one item, as it gave it; ticked where the record now holds.

### The pre-merge copy the record cites is not from the morning, is not named, and will be deleted

**Found** — The record said the before-merge records came from "a copy of the database taken that morning"; it was taken at 19:27, is not named, sits in a scratchpad that is cleared, and differs from the pre-merge state in work that touches none of the fourteen fighters.

**Done when**

- [x] The record's source for the before-merge records → named by its file and time (19:27, 2026-11-28), with no claim that it is from the morning.
- [x] The before-merge values for 45, 75, 79, 109, 242, 267 and 545, and the duplicates' bouts used for each → stated in the record itself or kept somewhere that lasts, so they can be checked once the scratchpad is cleared.
- [x] Changes between that copy and the merges that touch none of the 14 fighters (bout 902, fighters 1294 to 1297, bout 903, event 238) → said to leave the baseline valid for those fighters, or not mentioned as if the copy were the exact pre-merge state.
- [x] The table's values, the backup, the one transaction, the guard on the double-counted value, and 545 left as it was → unchanged in the record.

**Not asked** — No new writes to `data/boxing.db`, and no copying the scratchpad file into the repo, unless Erez wants that.

It also noticed, outside this fix, that bout 40 (79 v 80) is a TKO won by B while Christian Mbilli's (79) record shows no loss; raised with Erez.

## What was done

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

Reviewed by: read-only Explore subagent, a cold check per `docs/reviewer.md` of this record against the databases opened read-only, 2026-11-28; its finding is the review above
