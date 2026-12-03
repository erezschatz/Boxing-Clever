# The sheet's first 240 bouts, dated

## Context

Erez, 2026-12-03, after clicking through to fighters' records: "I'll also
should go over that missing dates in the start of the excel, add that as a
task for later, it's just a matter of searching for the fights and adding
their dates and location of the events. Now that I can click on a fighter
and see "my" record of theirs, there's a good reason for it."

The first 240 bouts of the Numbers sheet (lines 2–720 of the export) stand
under no `Date/Location` cell (`docs/IMPORT.md`, Source A), so the sheet's
import rejects them on every run and they are in nobody's record as
witnessed. D149 left them out and rejected "Erez adding dates to the Numbers
file and exporting again (offered, not chosen)"; this task is that, chosen
now (the decision below supersedes D149).

**Promise.** Every fight I scored in the sheet is in the app, on its night
and at its venue, and counts in the fighters' records as I witnessed them.

**Acceptance.**
- [ ] Erez: each group of the first 240 bouts has a `Date/Location` cell in the Numbers sheet, in the form the import reads (`DD/MM/YYYY, venue, city, region, country`), found by searching for the fights
- [ ] Claude: the sheet exported again (`scripts/sheet-export.jxa.js`) and imported into a copy of the database; the run reports how many of the 240 were written and lists any still rejected, by reason; a second run writes none
- [ ] Erez: the import run into the real database, and a few of the newly dated fighters' cards checked against the sheet

## Decisions

### 2026-12-03 · The sheet's undated bouts are dated in the sheet and imported (supersedes D149)

**Decision** — Erez finds the date and place of each event among the sheet's first 240 bouts and adds its `Date/Location` cell to the Numbers sheet, in the form the import already reads. The sheet is then exported and imported again as before; the import's rules are unchanged, so nothing about these bouts is guessed. Erez: "A guy can change their mind, I didn't think that will be of significance as I'd need to pick up those god knows how many events, but now that I see the app in action, it does feel like I should, so I'm changing my D."
**Rejected** — Leaving the 240 out (D149). Importing them under an event with no date, or with a date worked out from the fighters' records, as D149 already rejected: a bout belongs to an event on a day.
**Why** — With each fighter's record as witnessed one click away, 240 scored fights missing from it is a gap Erez now sees in use; the cost (searching out the events) is his to take on, and the import needs no change to take them once dated.
Supersedes: D149
