# A weight typed wrong on the night can be mended; the marquee's rank says "#9"

## Context

Erez, 2026-12-03, with a screenshot of the scorecard (Giyasov v Cattarall,
round 1 scored, a draft): "there's no reason to write TBRB #9 under the
TBRB title, just #9 will do, but what the hell happened on the weights of
the right hand side? I had the fighter at oz and entered a lbs weight I
guess, but I can't seem to fix it?" Cattarall's marquee read "146 st 11 lb
3 oz": his unit was stone, and "146.8" typed in it was read as 146.8 stone
(2,055.2 lbs). Editing the fighter changed his row only: the bout had taken
its as-of snapshot at the first save, and D32 says later saves never change
it, so nothing could reach the scorecard. Asked how a wrong snapshot weight
should be fixed, Erez chose "while draft: editing the fighter mends it; a
finalised bout stays fixed".

**Promise.** A weight or colours typed wrong while scoring is put right by
editing the fighter, and the scorecard shows it; a decimal typed with stone
chosen is refused instead of stored as stone; the marquee's TBRB figure is
"#9", not "TBRB #9".

**Acceptance.**
- [x] Erez: on Giyasov v Cattarall (a draft), Edit bout → Edit beside Cattarall, set the unit to lbs and the weight to 146.8, save both dialogs → Cattarall's marquee reads "146.8 lbs" at once, his record unchanged
- [x] PATCH of a fighter's weight, unit or colours with `?bout=` writes them into that bout's snapshot when it is a draft with their side taken and no later bout of theirs saved; the record and rank stay as first taken; no `?bout=`, a bout not theirs, not yet saved, finalised, or followed by a later saved bout is untouched; a later bout not yet saved does not block (tests)
- [x] The fighter form refuses a stone weight whose stones are not whole ("146.8", "9.25", "10.5 3") with a message saying a decimal is lbs or kg; "9 5 3", "9 .5" and "10 6 4.5" still read (tests)
- [x] The marquee's TBRB stat is "#N", or "Champion" for rank 0; `rankText` elsewhere (the fighter card) is unchanged (test)
- [x] `deno task test` and `deno task check` run green by Claude; seeing the marquee is Erez's

## Decisions

### 2026-12-03 · A draft's weight and colours follow an edit of the fighter made from that bout's dialog (amends D32)

**Decision** — `PATCH /api/fighters/:id?bout=<id>` also writes the fighter's weight, unit and colours into that bout's as-of snapshot when the bout is theirs, is a draft, is not marked `no_snapshot`, has their side taken, and no later bout of theirs (by event date, then card order) has been saved or finalised. The bout dialog's "Edit" beside a fighter sends `?bout=` only when that fighter is already the stored bout's fighter on that side; a bout being set up, a fighter being put in, and the fighters page send none, and mend nothing. The record and the TBRB rank in the snapshot stay as the first save took them. A `bout` that is not a positive whole number is `400`; one that does not qualify is ignored and the fighter is still saved.
**Rejected** — D32's "later saves never change it" for every part of the snapshot, which left a weight typed wrong before the first save stored for good (Erez's Cattarall, 146.8 stone). Mending the fighter's latest bout found by the server, without the client naming it (this task's first draft): the reviewer showed it writes today's weight into an older unfinished draft when a new bout is being set up, and misses tonight's draft when a later card is already set up. Retaking the weight and colours at each draft save of the card, which would leave the marquee wrong until the next save. Fields for the weight and colours on the night in the Edit bout dialog, which work for finalised bouts too but add a form (Erez chose the draft-only fix). Mending every draft of the fighter, which would write today's row into a reopened bout from a night long past.
**Why** — The record must be taken once and before the count (§6, §7), which is why D32 freezes the snapshot. The weight and colours count nothing. An edit made from a bout's own dialog says which night it is about, and while that bout is a draft and no later night of theirs is taken, the fighter's row is how they stood that night. The scorecard reads the bout again when the Edit bout dialog closes, so the mend shows there at once.

### 2026-12-03 · Stone is typed in whole stones; a decimal is refused at the form

**Decision** — `readWeight` in `front/entry.ts` refuses stone input whose stones part is not a whole number, saying a decimal is lbs or kg. Pounds and ounces may still be decimals. `parseStoneLbsOz` in `server/rules/weight.ts` is unchanged (D21 stands), so the Numbers sheet's import reads as before.
**Rejected** — Changing `parseStoneLbsOz` itself, which D21 keeps as v1 read it and the sheet import uses. A plausibility range of pounds for every unit, which would also catch a heavyweight typed in kg but needs limits nobody has set.
**Why** — "S L O" is how stone is typed and shown (D36); a decimal stone count is never what is meant, and the one that happened was a pound weight typed with stone still chosen, stored as 2,055 lbs. With it refused, the fighter form's unit switch keeps the text as typed, so choosing lbs then saves it.

### 2026-12-03 · Under the marquee's "TBRB" label the rank is "#9" or "Champion"

**Decision** — The scorecard's marquee shows `rankUnderLabel(rank)` (`front/format.ts`): "#N", or "Champion" for 0. `rankText` ("TBRB #N", "TBRB champion") stays where no label says TBRB, as on the fighter card.
**Rejected** — Changing `rankText` everywhere, which would leave a bare "#9" where nothing says whose rank it is.
**Why** — Erez: "there's no reason to write TBRB #9 under the TBRB title, just #9 will do".

## Review · 2026-12-03

Read cold by an Explore subagent against the staged diff and this file
(`docs/reviewer.md`). Its findings, all answered before the commit:

- **A fighter saved from the bout dialog mended a draft about to stop
  being their latest.** The first draft found "the latest bout" on the
  server, so setting up a new bout and typing tonight's weight wrote it
  into an older unfinished draft, even if the bout form was then
  cancelled. Answered by D194 as written above: the dialog names the bout
  with `?bout=`, and only when the fighter is already in it.
- **A later bout with no snapshot hid tonight's draft.** A next card set up
  in advance was "latest", so nothing was mended and nothing said so.
  Answered: only a later bout that has been saved or finalised stops the
  mend (third new test).
- **The record called the new tests tier-3.** They are tier 2, as their
  file is; corrected.

It found the rest of the record true to the diff, `save`'s other caller
(POST) and the merge unchanged, and no schema change, migration or
dependency.

A second cold read, by another Explore subagent, of the answered diff:
all three findings hold in the code (`?bout=` sent only for a fighter
already in the stored bout; only a later saved or finalised bout stops the
mend; the tests named tier 2), and nothing new.

## What was done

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
2026-12-03. Cattarall's marquee in the running app is Erez's box; Erez
verified it 2026-12-03: "fixed it, shows 146.8 lbs now".

Reviewed by: two Explore subagents (cold reads, docs/reviewer.md), 2026-12-03
