# Decisions

Dated, append-only. A decision is reversed only by a new entry naming the one
it supersedes (`Supersedes: D<n>`).

D1–D47 below were written in this file by hand, up to 2026-11-14. From D48 on,
a decision is written in the task file of the work that made it, under
`## Decisions` (format in `tasks/README.md`), and compiled here by
`deno task record` before each commit, below the marker line. Nothing in this
file is edited by hand any more, the entries above the marker included.

---

### D1 · 2026-10-31 · An Atrium chamber, not a standalone server
**Decision:** The server is a chamber (`mod.ts` exporting `{domain,
displayName, fetch}`), mounted in Atrium's single Deno process, using
Atrium's auth, TLS and import map. Hono for `/api/*` because that is the
chamber convention Mandy and Dentro already follow.
**Rejected:** Keeping v1's own process behind pm2; a standalone Deno server
with its own login.
**Why:** One process, one dependency list, one login is the point of Atrium.
Carrying a second server and a second auth for one user is the mistake v1
made in a different form.

### D2 · 2026-10-31 · Private, single user
**Decision:** Everything sits behind Atrium's login. No roles, no public
read-only view.
**Rejected:** A public fight database with scoring behind login.
**Why:** The data and the app are the user's own. If that ever changes it is
a new decision, and the schema does not care either way.

### D3 · 2026-10-31 · Hand-written SQL, no ORM, no query builder
**Decision:** `server/db/` is one module per table of plain functions over
`node:sqlite`, with parameterised SQL written by hand and numbered `.sql`
migrations applied by a ~40-line runner.
**Rejected:** TypeORM (v1), Prisma, Drizzle, Kysely.
**Why:** Ten tables. The ORM would be more code than the SQL, and the two
places v1 needed real ORM behaviour (the five-relation load, the merge
transaction) are a join and a `BEGIN`. The user's standing position is that
an ORM has to earn its keep and none does at this size.

### D4 · 2026-10-31 · One relational database (SQLite); the Mongo document becomes columns
**Decision:** SQLite via Deno's built-in `node:sqlite`, one file, backed up
with the Atrium server. Round scores and deductions are rows, not a JSON
blob. The pre-fight snapshot that v1's Mongo document carried is kept as
explicit as-of columns on `bout`.
**Rejected:** v1's MySQL + MongoDB split; MySQL alone; Postgres; JSON
columns for the scorecard.
**Why:** The dual-DB design was chosen to try dual DBs, and because
"rounds × scores × deductions" felt byzantine as tables. It is three small
tables. Rows are what make phase 2 (trajectories, knockdowns per fighter,
scores per judge) a query instead of a document scan. MySQL's only argument
was "the data is there", and that is a one-time import. SQLite also makes
every server test run against a real in-memory database.

### D5 · 2026-10-31 · Missing resource is 404
**Decision:** Every single-resource endpoint returns `404 {error}` when the
id does not exist.
**Rejected:** v1's behaviour — `200` with an empty body, a NestJS default
nobody chose.
**Why:** v1's own client already carried an `if (status === 404)` branch
that never ran. The client expected it; the server never held up its end.

### D6 · 2026-10-31 · lit-html standalone, not Lit
**Decision:** `lit-html` for templates, with a hand-written base class
(~40 lines) for render-on-change and a small URL router. No LitElement, no
Shadow DOM, no signals library.
**Rejected:** React (v1); Lit (LitElement); no library at all.
**Why:** The compromise already reached on Attune: as little framework as
possible, with sane templating. There is no global CSS framework here to make
Shadow DOM a liability, so Lit would be *acceptable* — but four pages do not
need a component model, and the base class is smaller than learning one.
Reversible without ceremony if a page proves it needs reactive properties.

### D7 · 2026-10-31 · No bundler
**Decision:** The front end is static ESM. `lit-html` is pinned in the
browser import map (esm.sh); `front/*.ts` is served by Deno in dev
(transpile on request) and emitted once by `deno task build` at deploy.
**Rejected:** Vite (v1), esbuild, `deno bundle`.
**Why:** A build step is a dependency and a moving part for what is four
pages. If `deno task build` turns out to be inadequate (import-map
rewriting, say), esbuild is the fallback and gets its own entry here.

### D8 · 2026-10-31 · The Numbers sheet is imported from a CSV export
**Decision:** The sheet is exported from Numbers to CSV by hand once; the
importer reads CSV. The original `.numbers` stays in `docs/reference/`.
**Rejected:** Parsing `.numbers` directly (Python `numbers-parser`).
**Why:** A dependency and a second language for a step that runs once. The
sheet has not changed since April 2025.

### D9 · 2026-10-31 · Laptop first; no mobile layout in phase 1
**Decision:** The scorecard is designed for a laptop screen while watching.
**Rejected:** Mobile-first (considered in Sept 2026; went to Nine Bars).
**Why:** The user watches at home with the laptop always available. A touch
layout is phase 2 at the earliest.

### D10 · 2026-10-31 · No service worker / PWA shell
**Decision:** v1's `sw.js` and manifest are not carried.
**Rejected:** Keeping the PWA shell.
**Why:** The app is online by nature (it writes to a server) and sits behind
Atrium's login, which the service worker would have to cooperate with. A
manifest can return later if an installable window is wanted.

### D11 · 2026-10-31 · Browser end-to-end tests parked
**Decision:** Tiers 1–3 (rules, HTTP contract, state across requests) are
the automated suite. Browser journeys are verified by the programmer.
**Rejected:** Playwright journeys from the start (v1's cutting-weight Part
III, tier 4).
**Why:** Playwright is the single heaviest dependency the project could
take, and the three server tiers cover everything the data cares about. If
the scorecard page regresses twice in a way the programmer only catches by
hand, this is reopened.

### D12 · 2026-10-31 · Strict staging: the commit is the scene
**Decision:** One developer; `git commit` is the unit of complete work.
**Rejected:** The adapted (pull-request) staging used on team repos.
**Why:** No team, no PR gate to lean on. The runbook installs the commit
gate.

### D13 · 2026-10-31 · Fighter record is stored and derived
**Decision:** `fighter.won/lost/draws/nc/kos` are stored, updated
transactionally on finalise, and recomputable from bouts by a script. The
bout's as-of snapshot is the historical truth; the fighter row is the
current convenience.
**Rejected:** Computing the record on every read; snapshot-only.
**Why:** Imported fights carry the record *as the sheet recorded it*
(including fights not watched), so the record cannot be rebuilt from bouts
alone — the latest snapshot plus results since is the recompute rule, and it
needs a stored column to land in.

### D14 · 2026-10-31 · TBRB names resolve by alias, never by fuzzy match
**Decision:** A `tbrb_snapshot` row links to a fighter only through an exact
match on `fighter_alias`. Unmatched names stay unlinked and are listed for
the user to link by hand (which creates the alias).
**Rejected:** Levenshtein / token matching; auto-creating fighters from
ranking rows.
**Why:** Rankings must never attach to the wrong fighter; one wrong link
poisons a trajectory silently. The ranking lists are ~15 names × 18 classes,
and the user links a name once.

### D15 · 2026-10-31 · Repo lives on GitHub from day one
**Decision:** `github.com/erezschatz/Boxing-Clever` is the remote; local
folder `~/dev/Boxing-Clever-gh`; the project name is unchanged.
**Rejected:** Phorge-first with a GitHub mirror later (the usual pattern).
**Why:** Cross-session reach for Claude Code and visibility were asked for
explicitly. The v1 repo stays on Phorge as the reference.

### D16 · 2026-10-31 · Atrium mount deferred to deployment
**Decision:** Development and verification run on the standalone track
(`deno serve mod.ts`). Mounting in Atrium is first exercised in task 14, or
earlier only if its absence becomes a showstopper.
**Rejected:** Mounting the chamber in a local Atrium as part of task 01.
**Why:** Atrium does not run on the development machine; it runs on the
server. The chamber contract is three fields and a fetch handler, and
`server/static.ts` already removes the one place a local Atrium would have
been needed. Verifying the mount early would cost a local Atrium setup for
no information the deploy step will not give.

### D17 · 2026-11-02 · Heavyweight has no weight limit in the table
**Decision:** `weight_class.lbs` and `kg` are nullable, and Heavyweight's are
null: the class has a floor, not a limit. kg for the other classes is
lbs × 0.45359237 to three decimals.
**Rejected:** Copying v1's seed, which gives Heavyweight Cruiserweight's
200 lbs / 90.718 kg; a sentinel such as 999.
**Why:** v1's row is a typo that would make a 250 lb heavyweight look over
the limit the moment anything compares weights (phase 2 trajectories, or a
weigh-in check). Null is what "no limit" means; a sentinel is a number that
lies. v1's hand-typed kg were off in the third decimal for six classes, so
they are computed rather than copied. Atomweight stays: v1 has it and the
spec says 18, though TBRB ranks men only and will never list it.

### D18 · 2026-11-02 · The schema refuses shapes; the rules judge cards
**Decision:** SQL constraints enforce what no valid card could contain:
the checked sets (side, corner, holder side, decision code, winner,
deduction reason, weight unit, import source), points 0–10, ranges on
rounds, ranks and record counts, ISO dates on `event` and `tbrb_snapshot`,
a result on every finalised bout,
and a deduction only in a round that has a `round_score` row for that side
(composite foreign key). Everything that depends on the card as a whole —
which winner each decision type allows, no gaps, the stoppage round —
is `server/rules/` (task 03), checked before anything is written.
**Rejected:** Encoding the decision-type/winner table and the no-gaps
invariant as triggers or CHECKs; leaving the schema unconstrained and
trusting the rules alone.
**Why:** Imports and hand-written scripts write to the database without
going through the API, so the shapes must hold there too; but the rules
are the subject matter of the app and belong in one readable place (CLAUDE.md
*Code rules*), not duplicated as SQL that has to be kept in step.

### D19 · 2026-11-02 · An alias names one fighter
**Decision:** `fighter_alias.alias` is unique across all fighters. Two real
fighters with the same name are told apart by giving one of them a
distinguishing alias, by hand.
**Rejected:** Letting the same alias belong to several fighters and having
TBRB linking and the importers report the ambiguity.
**Why:** D14 makes the alias the only way a name becomes a fighter; if one
alias could resolve to two fighters, every lookup would need an ambiguity
path, and the safe answer in every case would be "do not link". A unique
alias makes that refusal happen once, when the second alias is added,
instead of on every lookup. Same-name fighters among those watched are rare
enough to handle by hand.


### D20 · 2026-11-03 · Which decisions are stoppages, and what a card may look like
**Decision:** The rules (`server/rules/decisions.ts`) give each decision code an
ending. `KO` `TKO` `RTD` `TD` `DQ` `T` are stoppages: the result round is
required and is the §4 stoppage round (0–0, deductions only), and nothing
comes after it. This holds whichever round convention is used for an RTD.
`UD` `MD` `SD` `DEC` `MT` `D` go the distance: every scheduled round is
scored 10–9, 9–10 or 10–10, and the result round, if given, is the last one.
`NC` is either, and the card says which: a stoppage when its result round
is before the last scheduled round, or is the last with a 0–0 row;
otherwise a fight overturned after going the distance, held to the
distance shape. A card with no rounds at all is valid with any result,
including a stoppage whose round is not known, for a bout watched but not
scored and for v1's unscored bouts re-saved after import. Rounds are a set:
the order they arrive in does not matter. Nothing checks that the scorecard
agrees with the decision.
**Rejected:** Scoring the partial round of a technical decision or draw as
the judges do (it would make §4 depend on the decision type); requiring
every finalised bout to carry a full card; one fixed shape for NC.
**Why:** SPEC §4 states the stoppage rule without naming which results are
stoppages, and the validator cannot work without knowing. The scorecard is
the viewer's bookkeeping; the result is carried by the decision (v1
CLAUDE.md), so an incomplete technical round is recorded the same way as a
knockout round. The NC cases are both real: an accidental clash early, or a
win overturned weeks later.

### D21 · 2026-11-03 · The weight port: exact pound, unreadable stone is null
**Decision:** `server/rules/weight.ts` keeps v1's six functions and their
contracts: pounds as the pivot, two decimals, "S L O" stone entry and
display, the same unit names. Two changes: kg converts with the exact
international pound (0.45359237 kg) instead of v1's 2.20462, and
`parseStoneLbsOz` returns null for input that is not one to three
non-negative numbers, where v1 read junk or an empty string as 0. Each
part is still read with `Number()` as in v1 (so ".5" and "1e1" parse), and
an unknown unit still passes the weight through, as v1's `default`
branches did.
**Rejected:** Porting v1's factor and its silent zero unchanged.
**Why:** The factor is the same one D17 uses for the weight classes; one
constant for the app. Compared against v1's own file (2026-11-03: 0–200 in
0.01 steps through all three units, 90–300 lbs in 0.05 steps back and to
"S L O", 12 stone strings, 4 unit names; 81,019 calls), the only
differences are kg conversions, by one cent, in 568 of them. The silent
zero would let a typo store a fighter at 0 lbs; IMPORT.md requires a weight
that cannot be parsed to be rejected, which needs "unreadable" to be
distinguishable from 0.

### D22 · 2026-11-03 · A technical decision or draw scores its last round (supersedes D20 in part)
**Decision:** `TD` and `T` are no longer stoppages in D20's sense. They
"go to the cards": the result round is required (on a scored card), is
the last round recorded, and is scored like any other round (10–9, 9–10,
or 10–10 when it ended almost at once), never 0–0. `KO` `TKO` `RTD` `DQ`
keep D20's 0–0 stoppage round, and `NC` keeps D20's two shapes. For now an
RTD is treated like a TKO: its result round is 0–0. Erez gave the usual
convention, "ended at 3:00 of round X". Whether round X, which was fought
in full, should then be scored rather than recorded 0–0, and whether RTD
stays a code apart from TKO, are open (`tasks/questions-2026-11-03.md`).
**Rejected:** D20's 0–0 for the technical round.
**Why:** Erez, 2026-11-03: the judges score the round the fight was
stopped in, and on a technical decision that score counts. D20 had reasoned
that the card is bookkeeping and that a stopped round is never scored; that
holds for a stoppage, not for a fight that goes to the cards.

### D23 · 2026-11-03 · Deleting a finalised bout is guarded twice; deleting bouts never deletes the event
**Decision:** Any bout can be deleted, finalised ones included, and every
delete is confirmed. For a finalised bout the front end asks twice. First:
"this is a finalised fight, are you sure?". Then a dialog showing what both
fighters' records will become, with three choices: delete and reset the
records, delete and keep the records, or cancel back to the fight. The API
takes that choice as `DELETE /api/bouts/:id?records=reverse|keep` and
answers `409` for a finalised bout without one. Deleting a bout never
deletes its event, not even when it was the last bout. An event is deleted
only by deleting the event. SPEC's existing rule that this refuses while
any of its bouts is finalised is unchanged for now; whether it should
instead go through the guarded flow is open (`tasks/questions-2026-11-03.md`).
"Keep the records" leaves the result in the fighters' stored records with
no bout behind it, which `scripts/recompute-records.ts` (D13) would undo;
how a kept result survives a recompute is open in the same file.
**Rejected:** Refusing to delete a finalised bout; always reversing the
records; deleting an event along with its last bout.
**Why:** Erez, 2026-11-03: a fight can be deleted even after finalising,
but heavily guarded, and the user chooses whether the records are reset.
The typical mistake is a fight entered under the wrong event (Dec 12 in
Las Vegas instead of Dec 14 at MSG). The user deletes the fight and
re-enters it under the right one, and the wrong event must still be there
afterwards. Supersedes the promise of `tasks/delete-finalised-bout.md`
("never leaves a record counting a fight that is no longer there");
built under `tasks/guarded-bout-delete.md`.

### D24 · 2026-11-03 · The sheet's rounds under 9 are 9 less knockdowns
**Decision:** In the Numbers sheet, a side's round written as `8`, `7`, …
is imported as points 9 with one one-point deduction per point below 9,
and the round then passes §1. Erez named the two reasons to choose from,
"general or KD". Claude chose `knockdown` as the default, on his "95% of
the time it's a KD", and every such deduction carries the note `reason
assumed (import)`, so the scorecard can mark it (task 07's marker). If the
sheet's cell colours turn out to tell a knockdown from a foul, and can be
read, the colour gives the reason instead
(`tasks/sheet-deduction-colours.md`). A round where neither side has 10
(`9`/`9`: the round's winner was docked a point) cannot say who won it;
how to import it is open (`tasks/questions-2026-11-03.md`), and until then
the importer rejects it. This is the one thing the importer infers, against
IMPORT.md's "nothing is guessed" and task 11's promise; the note is what
keeps it visible.
**Rejected:** IMPORT.md's earlier plan to store `8` as points 8 with no
deduction (it fails §1, so such a card could never be edited after import;
task 03's open note); `other` ("general") as the default.
**Why:** Erez, 2026-11-03: there is no 10–8 as points, it is a 10–9 with a
deduction, so 8, 7 and below are 9-point rounds with 1, 2, 3… points
deducted, and about 95% of them are knockdowns.

### D25 · 2026-11-03 · A bout's TBRB rank is the last list before the fight; off the list is unranked
**Decision:** A fighter's TBRB standing for a bout is read from the last
snapshot prior to the fight, weekly or monthly. Two edges are open
(`tasks/questions-2026-11-03.md`): whether a list dated the day of the fight
counts, and whether a list can be too old to count (the 2024 → now history
gap). Until they are answered, the rule is "on or before the fight date"
with no age limit. Listed means
that rank (0 champion); not listed means unranked. Claude added that there
is no separate "unknown" standing, which follows from Erez's "if a fighter
isn't ranked current to the fight … he's unranked". The rank is copied into
the bout with the rest of the snapshot (first save and finalise, SPEC §7),
but it is the one part of the snapshot that is re-derived later. When task 13's history tool stores an older snapshot, every bout
dated in the span that snapshot now governs gets its rank re-read.
**Rejected:** An "unknown" standing distinct from unranked; freezing
imported bouts' ranks at import, before the history exists.
**Why:** Erez, 2026-11-03: a ranking only matters if the fighter was ranked
at the time of the fight (Usyk–Fury was C v #1), and it is always the last
ranking prior to the fight. Imports (tasks 10–11) run before the history
back-fill (13), so a rank frozen at import would be "unranked" for most
historical bouts. This overrides the "never changed" in
`server/migrations/001-schema.sql`'s comment and the "forever" in task 05's
promise, for the rank only.

### D26 · 2026-11-03 · Contracted weight, not a catchweight class; missing weight is marked
**Decision:** A bout fought at a weight that is not a class limit records
that contracted weight; there is no "Catchweight" class. Each side of a
bout can be marked as having missed weight, and the mark is shown
prominently on the scorecard and in the fighter's history. Both sides can
be marked, or only one. The schema, API and display are
`tasks/contracted-weight-and-missed-weight.md`, which must land before the
imports (tasks 10–11).
**Rejected:** A 19th weight class called Catchweight; deriving "missed
weight" from the weigh-in figures.
**Why:** Erez, 2026-11-03: "there's no catchweight", just two fighters
fighting at a specific weight, either both coming in above it or one on it
and the other not, and he wants a fighter who missed weight marked and
highlighted. Claude's reason for marking rather than computing: the
weigh-in figures alone don't settle it (rehydration clauses, agreed
allowances).

### D27 · 2026-11-03 · Imported rows are not linked to their batch
**Decision:** `import_batch` and `import_reject` are the whole audit trail.
No `bout` (or other) row records which batch wrote it.
**Rejected:** An `import_batch_id` column on `bout`.
**Why:** Erez, 2026-11-03: it does not matter which import wrote a bout.
Closes the open note in task 02's record.

### D28 · 2026-11-04 · A fighter's record is typed in and correctable; merge keeps the target's
**Decision:** `POST /api/fighters` takes the record the fighter arrives
with (won, lost, draws, nc, kos; 0 when left out) and `PATCH` can correct
it, as in v1, where both DTOs carried it. After that, finalise moves it
(§6) and the guarded delete can reverse it (D23). Merging a duplicate
into a target leaves the target's record as it was and discards the
duplicate's, as v1's `FighterService.merge` did. Two fighters who fought
each other cannot be merged (`409`). Claude's call, from v1; Erez has not
ruled on it.
**Rejected:** A record that only finalise may move (a fighter first seen
at 25–1 would show 0–0); summing the two records on merge (a duplicate made
by an import carries the sheet's record, which overlaps the target's, so a
sum double-counts); recomputing on merge (the recompute script does not
exist yet, and D23's open "keep" question bears on what it would rebuild).
**Why:** The record is the record as known, including fights not watched
(D13), so it has to be enterable; and a typo in it has to be fixable
without SQL. A reverse after a hand correction can find a record that no
longer holds the result; it is then refused (`409`) and the user deletes
with `?records=keep`. Known consequence, open for Erez: a finalised bout
that moves to the target in a merge brings a result the target's record
never counted, and deleting it later with `?records=reverse` takes that
result off the target anyway. The below-zero refusal catches it only when
the target has nothing to lose. Until Erez rules, delete such a bout with
`?records=keep`.

### D29 · 2026-11-04 · The chamber migrates its database on first use
**Decision:** `mod.ts` opens `data/boxing.db` (or `$BOXING_DB`) on the
first request that needs it and runs the migrator then, so a fresh clone
or a deploy serves an up-to-date schema. Importing `mod.ts` opens nothing.
`deno task migrate` stays, for applying migrations without serving.
**Rejected:** Requiring `deno task migrate` before the server starts
(SQLite would silently create an empty file and every API call would fail
with "no such table"); opening at import time (the tests and Atrium import
the chamber, and the test permissions do not allow writing).
**Why:** The migrator is idempotent and applies each file in its own
transaction (task 02), so running it on every start is safe, and one
forgotten step on deploy no longer takes the app down.

### D30 · 2026-11-04 · How the API says no
**Decision:** Beyond D5's 404 and SPEC's 400-with-issues:
- a path id that is not a positive integer is a `404`, like an id that
  does not exist;
- a write the schema refuses becomes a client error in one place
  (`server/api/http.ts`): a missing reference (unknown fighter, class or
  title) or a failed CHECK is `400 {error, detail}`, a duplicate (a title's
  four fields) is `409`; a NOT NULL or primary-key refusal maps the same
  way (`400`, `409`); any other failure is `500`;
- the user's choice is missing or impossible: `409 {error}` (a finalised
  bout deleted without `?records=`, an event with a finalised bout, a
  merge of two fighters who met, a reverse that would go below zero); a
  fighter merged into itself is `400`;
- a finalised bout's fighters cannot be changed by `PATCH` (`409`), because
  its result has already moved those two fighters' records.
Bodies are strict: an unknown field is a `400`, not ignored.
**Rejected:** Checking every referenced id in each handler before writing
(the schema already refuses them, D18, and the checks would have to be
kept in step); `400` for a malformed id; moving a finalised result's
record increments to newly patched fighters.
**Why:** The schema is the authority on shapes (D18), so the API reports
its refusals rather than duplicating them. A strict body catches a client
sending `record` or `id` and believing it was saved.

### D31 · 2026-11-05 · A merge carries the duplicate's finalised results, shown first and approved (supersedes D28 in part)
**Decision:** Merging a duplicate into a target adds the results of the
duplicate's finalised fights to the target's record, so each fight is
counted once, in the record of the fighter who now owns it. The
duplicate's own typed-in record is still dropped (D28). Nothing changes
the record without the user's approval:
- `GET /api/fighters/:id/merge/:targetId` previews the merge: the target's
  record before and after, the duplicate's record that is dropped, and how
  many bouts (finalised among them), aliases and TBRB rows move;
- `POST` with `?records=add` carries it out. Without that, `409` with the
  same preview, and nothing changes. Every merge asks, even one that moves
  no finalised fight, because it still drops the duplicate's record;
- the answer is the preview, now carried out: what was done.
The guarded bout delete (D23) works the same way. Its `409` carries a
preview of both records before and after a reverse, and whether a reverse
is possible. A finalised delete answers `200` with both records before and
after (and which choice was made); a draft delete is still `204`, because it
touches no record. The approval is not tied to the preview the user saw: if
the duplicate gains a finalised fight between the preview and the POST, the
POST counts it. For one user at one laptop that window is not real.
**Rejected:** D28's merge that leaves the target's record alone. A merged
fight deleted later with `?records=reverse` would take off a result the
target never counted. Also rejected: summing the two records (D28's
reason: a double count), and refusing reverse for merged fights.
**Why:** Erez, 2026-11-05, choosing option 2 from the question D28 left
open: "make it explicit, tell me what happened, and ask me to approve it",
the opposite of the delete's "this will reset X's record to 20-0". The
server computes both previews, so the dialogs in task 08 show what the API
will do instead of working it out themselves.

### D32 · 2026-11-05 · The scorecard save: when the snapshot is taken, and three edges
**Decision:** `PUT /api/bouts/:id/card` writes the whole card in one
transaction. The first save of any kind, draft or final, takes the as-of
snapshot (SPEC §7), before this bout's result is counted, and later saves
never change it. Then:
- **TBRB rank, interim.** The snapshot's rank is the fighter's rank on the
  last list of the *bout's own class* on or before the event date (D25),
  and null when not on it. Which class's list should count is still Erez's
  question (`tasks/tbrb-rank-across-classes.md`), and a bout at a
  contracted weight (D26) will need an answer from it.
- **A draft's fighter replaced.** If `PATCH` puts another fighter in a
  draft bout, that side's snapshot is cleared and taken again at the next
  save. The other side keeps the snapshot it has, because each side is
  written on its own. A finalised bout's fighters cannot change (D30).
- **A finalised bout with no snapshot.** The imports (tasks 10–11) will
  leave bouts like this, already counted in both records. They are
  snapshotted with their own result taken off first, so the snapshot is
  still the record before the fight.
- **Back to draft.** Saving a finalised bout as a draft takes its result
  off both records (`recordChange(before, null)`, task 03). A change that
  would take a hand-corrected record (D28) below zero is `409`, as in the
  guarded delete.
- **The schedule.** `PATCH` of `scheduled_rounds` re-checks the saved card
  against the new schedule with the rules, and is `400` with the problems
  if the card no longer fits.
The card goes over the wire in one shape: `{rounds, deductions, result,
judges, is_draft}`. `GET` answers it as `card` with a read-only `totals`
computed by the rules, so a client can GET, edit and PUT back.
**Rejected:** v1's re-snapshot on every save (after finalise it captured
the record with this fight already counted). Keeping a snapshot of a
fighter who is no longer in the bout. Refusing a finalised bout's return
to draft. A rank from the fighter's best class (that is the open question,
not an interim).
**Why:** SPEC §7 wants the fighters as they stood on the night, and §6
wants the result counted once. The snapshot has to come before the count,
and only once. A snapshot of a replaced fighter is not "as of" anyone in
the fight. The bout's class is the one list a bout always has today, so
it is the least surprising interim until Erez answers.

### D33 · 2026-11-07 · One browser script, bundled by Deno itself; lit-html through the import map
**Decision:** The browser loads one module, `/app.js`: `front/app.ts` with
the pages and `server/rules/` bundled by `Deno.bundle` (Deno's built-in,
esbuild-based bundler, behind the `bundle` unstable flag in `deno.json`).
lit-html is left as a bare import for the pinned import map in
`index.html`, so the one browser dependency stays where D7 put it. In
development the dev server bundles on every request of `/app.js`
(`BOXING_DEV`, set by `deno task dev`), so a reload shows an edit without a
watcher; for deployment `deno task build` writes the same bundle, minified,
to `front/dist/app.js`, and the server serves that file whenever
`BOXING_DEV` is unset, with a 500 that says to run the build when it is
missing. Dev and deploy share one function (`bundleFront` in
`server/static.ts`). The server never serves `front/*.ts` raw.
**Rejected:** Transpiling each `.ts` file on request (`@deno/emit` from
jsr, a dependency that Atrium's import map would carry for a dev-only
job, and jsr is unreachable from the cloud workspace); spawning `deno
bundle` per request (an `--allow-run`, for the same esbuild); bundling
lit-html in (no esm.sh at runtime, but it contradicts D7 and the task's
"import map, lit-html pinned"); serving `front/dist/` whenever it exists
(a local `deno task build` would then shadow every later edit in dev
without a word).
**Why:** D7 wanted no bundler as a dependency, and this adds none: the
bundler is the runtime's. One bundle also means `server/rules/` reaches
the browser without the server exposing it as files, which keeps the
static handler to `front/`. The unstable flag is the cost, and SETUP.md
names esbuild as the fallback if Deno changes it.

### D34 · 2026-11-07 · Bout lists answer whole bouts; the pages join names themselves
**Decision:** `GET /api/events/:id/bouts` and `GET /api/fighters/:id/bouts`
answer each bout as `GET /api/bouts/:id` does: the row with its snapshot,
`titles` and `card`. The pages read the reference lists, every fighter,
weight class and title, once per page load and join ids to names in the
browser (`references()` in `front/api.ts`).
**Rejected:** Embedding fighter and class names in the bout view (two
shapes for a fighter, one of them partial, and the view no longer the
row); one request per bout for its titles (a card of ten bouts is eleven
round trips); a list endpoint that answers bare rows while the single
answers the view (the event page could not show the belts or the result
without the second choice).
**Why:** One user's database is a few thousand rows; three list requests
on a page load cost less than a second API shape to keep in step. The
view is the one way a bout is answered, so the browser's `BoutView` type,
imported from the server, holds for the list too.


### D35 · 2026-11-07 · The scorecard: when focus moves, what a draft keeps, a finalised card is read-only
**Decision:** Three choices on the scorecard page (task 07).
*Focus.* A points box takes whole numbers 0–10 as typed and refuses
anything else on the keystroke. Focus moves to the same side's next round
as soon as the entry cannot grow: any single digit but 1, or 10. A lone
1 waits for a 0, or for Enter (Tab works as ever). The row being scored
and the one after it are marked, as v1 did.
*Draft.* A draft save (the button, and leaving the page by link, reload
or closing the tab) replaces the stored card, so it is all or nothing: it
sends every typed round, from round 1 with no gaps, with the deductions,
judges and any result as loaded, and only when the rules accept that card.
The one round held back is the last typed one while one side is still
empty, and only if the server does not hold it yet; the page counts what
the server holds from the last card it sent, not the one it loaded. Anything else (a 9–9,
a box cleared mid-card, a gap, a result the typed rounds no longer fit)
sends nothing, and the line beside the button says why as it is typed, in
the error colour. A save never removes a stored round, except trailing
rounds whose boxes were both cleared. Saves go one at a time, and a page
loads its card only after the saves before it are done, so leaving by a
link and coming straight back reads the saved card. Leaving by link waits
its turn; on reload or closing the tab a `keepalive` fetch goes at once,
and the browser's "leave site?" prompt asks first whenever typed points
would be lost. The page is dirty only when its boxes differ from the
stored card. Merely opening a bout saves nothing, so a look does not take the
snapshot (§7).
*Finalised.* A finalised bout's card is shown read-only, with its result;
nothing is saved from the page. Changing it comes with the decision
dialog (task 08).
**Rejected:** v1's move-on-every-keyup (a 10 cannot be typed without
landing a 1 in the next round, or the field must guess); a fixed delay
before moving (slow, and wrong for a fast typist); saving the longest
prefix the rules accept (tried first: a save replaces the card, so a typo
in round 2 deleted every stored round after it); keeping the unsaved
remainder in `localStorage` (a second copy of the card that can disagree
with the database); relaxing the rules for
drafts on the server (§1–4 hold for every saved card, D18); saving from a
finalised card as a draft (it would reverse both records, §6, on a
keystroke).
**Why:** 10 and 9 are almost every entry, and both move on with one key
press but for the first digit of 10, which no rule can tell from a 1
without waiting. What a reload restores is what the server holds, so the
page sends only whole cards the rules accept, never one that quietly
drops what is stored, and says live what it cannot save.

### D36 · 2026-11-07 · A fighter's weight is stored in pounds; the unit is how it is typed and shown
**Decision:** `fighter.weight` (and the snapshot's) holds pounds whatever
the unit; `weight_unit` says which unit the user types and reads it in.
The fighter form reads lbs and kg as decimals and stone as v1's "S L O"
(`server/rules/weight.ts`), converts to pounds to save, and converts back
to show (`front/entry.ts`). Pounds are kept to the hundredth they are
shown in, so saving an edit unchanged changes nothing. Changing the unit in
the form converts what is typed, to the nearest ounce in stone and the
hundredth otherwise, so switching back and forth can move it by that much.
**Rejected:** Storing the number as typed, in its unit (decimal stone for
stone), which reads more literally but makes every comparison and every
class limit convert first, and differs from what v1 stored.
**Why:** v1 kept pounds (its BoxerForm converts before saving), so the v1
import (task 10) carries weights over unchanged, and the classes' limits
(D17) are in pounds already. SPEC's "weight + unit" did not say which; this
says it.

### D37 · 2026-11-07 · The forms: dialogs that answer a promise; the rules shape a finished card; a finalised card is reopened to be edited
**Decision:** Three choices in task 08.
*Dialogs.* Every form is a `DialogForm` (`front/dialog.ts`): a native
`<dialog>` made when it opens and removed when it closes, over whatever
page is showing, which answers a promise with what it made, or null when
cancelled. A form can open another over itself (a new fighter, or the
fighter form from the bout form's search). A request runs inside the
dialog, and a refusal is shown there with the server's reasons, so the
user fixes it without starting again. The scorecard's task-07 deduction
placeholder is replaced by one.
*End bout.* The decision dialog sends the code, winner, round, time and
judges. It never shapes the card. `finalCard` (`front/scorecard.ts`)
passes the rounds scored on both sides through `shapeForResult`, a new
rule in `server/rules/scoring.ts` (§4), and then through `validateCard`.
`shapeForResult` puts a stoppage round at 0–0 with only its own
deductions, keeps a technical decision's last round as scored, and drops
everything after the end. A card with only a deduction on it counts as
scored, so a knockdown and a KO in round 1 is round 1 at 0–0. `finalCard`
drops nothing typed without a word. A round with one side empty, points
typed after the round the bout ended in, or a deduction after it are
reported for the user to correct. Only the stoppage round may be half
typed or empty, since it becomes 0–0. The dialog offers the last round with
points or a deduction in it. A card the rules still refuse is not sent, and
the dialog says why. On a finalised bout the same dialog is titled "Change
decision" and says that both records change at once. While a finalise or
a reopen is under way, no draft save is sent, however the page is left, so
nothing can undo it (D32).
*Finalised cards.* A finalised bout's card stays read-only. Its decision
can be changed in the same dialog. Fixing a round means "Reopen as draft",
which asks first and then saves the card as a draft with its result (D32:
the result comes off both records). The result stays because the card's
shape depends on it: a KO's 0–0 round is only valid with a stoppage. Rounds
before the end can then be corrected and saved, and "End bout" finalises
again, or moves where the bout ended.
*Dialog lifecycle.* Escape does nothing while a request is out. The back
button closes an open dialog along with its page. A page reads its lists
again however a form closes, so a fighter or title made inside a cancelled
bout form is not lost and made twice. A fighter edit sends only the fields
it changed, so an edit made from a stale list cannot write an old record
back. The bout form refuses a title of another class, which the server
does not check.
**Rejected:** Dialogs written into each page's template (task 07's first
deduction dialog hit `showModal` before lit-html had put it in the
document, and nesting one form over another needs a second copy in every
page); the decision form typing or zeroing the stoppage round itself (the
rule would then live in a template, untested, and the server's §4 check
would be a second opinion rather than the same one); editing a finalised
card in place (every save would re-run §6 on a half-edited card);
reopening without the result (tried: the server refuses the 0–0 round of a
KO without its KO); a server guard against a finalised bout's return to
draft (D32 chose to allow it); letting the rules drop what was typed after
the end (the dialog's round could be wrong, and a real round would be lost
in silence).
**Why:** The rules are the subject of the app and are tested with nothing
running (CLAUDE.md), so the card a result implies is computed by them in
the browser, as the totals already are. Reopening says out loud that the
records move, which an edit in place would hide.

### D38 · 2026-11-07 · Choosing a fighter in the bout form: Enter, or a name typed in full
**Decision:** After Erez's first run of the bout form, where typing two
names and pressing Save only said "choose both fighters". In the fighter
search, a name typed in full is listed first, then the shortest names. The
top match is highlighted and the arrow keys move it. Enter takes the
highlighted match. Enter in the search never saves the bout. On Save, and
on Enter when the list is empty, `resolveTyped` (`front/entry.ts`) judges
the text against every fighter, not just the eight listed. It takes the one
fighter whose full name it is: first and last name, or with the nickname,
quotes optional; accents, case and spacing ignored. Otherwise it says what
to do:
- pick from the list, for a partial name;
- pick one, for a name two fighters share, even when one of them is
  already on the other side;
- the name is already the other fighter;
- or the name is not in the list, and only then does Enter open the new
  fighter form with it.
**Rejected:** Choosing as you type (the first match changes with every
letter, and "Tyson" would pick someone before "Fury" is typed); taking the
top match of a partial name on Save (a guess the user did not see made);
a `<datalist>` (no way to tell two fighters with the same name apart, and
no record beside the name).
**Why:** The name typed in full is what the user meant. A partial name or
a shared one is a search, and only the user can turn it into a choice.

### D39 · 2026-11-07 · Focus goes across, then down; the pages never say "draft" (reopens D35's focus rule)
**Decision:** Asked by Erez after his first run. Two changes.
*Focus.* This replaces D35's "focus moves to the same side's next round".
After a box is scored, focus goes across to the other fighter's box in the
same round. If that box already has a score, it goes to the other
fighter's box in the next round (`nextBox`, `front/scorecard.ts`).
Scoring forward into empty rounds, the card is scored by alternating,
whichever side a round was started on. Focus only moves into an empty box.
When a score is corrected among rounds already scored, focus stays where it
is; otherwise it would land on a selected score, and the next key would
overwrite it. The rest of D35's focus rule stands: when an entry is
complete, and a lone 1 waiting for Enter. The marked rows now follow this
order: the round being scored, and the round focus goes to next when that
is another round.
*Words.* The pages do not say "draft".
- On the event page, a bout with no result shows "Score", linked to the
  card.
- A result that is not final, on a bout reopened for scoring, reads
  "… · not final".
- The scorecard says "Save progress", "Progress saved" and "Reopen
  scoring" (Erez's words: "save progress or save fight").
- `is_draft` stays in the API and the code, where it is precise.
**Rejected:** On "move to next row", the same fighter's box in the next
round. After A then B, that would land on B, and the next score typed
would be B's, out of turn. Also rejected: keeping "draft" on the pages (it
is the API's word for an unfinished card, not how a scorer thinks of a
fight).
**Why:** Rounds are scored as pairs, 10–9, one round after another, so
the box after a score is the other half of the pair. "Score" says what
the link is for.

### D40 · 2026-11-07 · v1's fate is not part of this rewrite
**Decision:** Erez's word: whether v1 keeps running, sits unused, or is
deleted with its data kept "is not something we should be basing this
rewrite's completion upon". No task, box, milestone or test here depends
on what happens to v1. The changes:
- Task 14 is "Deploy". It no longer retires v1, and its box that stopped
  v1's pm2 processes is gone.
- PLAN's milestone after 14 is that the chamber is the one in use, with
  all the data in it.
- SPEC's suite is green "before every deploy", not "before v1 is retired".

v1 stays what it is to this repo: a read-only reference for behaviour, and
the source of data that the importer reads (task 10). D1's rejected "keep
v1's own process behind pm2" is about the shape of v2's server, not about
v1.
**Rejected:** Retiring v1 at task 14 (the plan had it from the skeleton,
2026-10-31, with no decision behind it). Recording retirement as Erez's
choice and keeping it in the plan.
**Why:** The rewrite is done when the new app does its job with all the
data in it. What becomes of the old app is a separate decision, with its
own timing, and it should not be made by a checklist written before either
app was compared in use.

### D41 · 2026-11-07 · A points decision follows from the judges' cards
**Decision:** Erez, after scoring his first fight on v2: he used to tally
the cards by hand, but "if it's 2 judges to 1 for fighter A then it's a
split decision and a win, … why not have the UI figure that on its own".
`decisionFromCards` (`server/rules/decisions.ts`, §5) reads each card as
won by one side or even:
- 3–0 is UD; 2–1 is SD; two for a side and one even is MD;
- two even and one won is MT (majority draw);
- three even, or one each and one even, is D.

In the decision dialog, once all six totals are typed, the type and the
winner are filled in from the cards, with a line saying so ("SD for …,
from the cards (2–1)"). The decision must still be the cards' to give
(`fillFromCards`, `front/entry.ts`): one of UD, SD, MD, MT or D, so never
the generic DEC, a stoppage, a technical decision or draw, or a
no-contest; and not one the user has chosen. Picking a decision or a
winner, or opening the dialog on a bout that already has a result
("Change decision", or a bout reopened for scoring), makes the decision
the user's. After that, a later fix to a card never changes it.
**Rejected:** Checking the user's choice against the cards and refusing a
mismatch (cards are sometimes misread or misreported; the result is the
user's to record, and SPEC §5 says the scorecard never has to agree with
the decision). Filling the type for TD/T from the cards as well (they are
already chosen as technical, which the cards cannot say).
**Why:** The type of a points decision is arithmetic on the three cards,
and arithmetic is what the rules are for. It is filled, not forced, so the
rule can be corrected in use: Erez said he may revise it.

### D42 · 2026-11-07 · A belt is regular or interim; vacancy is the fight's; Silver is an area
**Decision:** Erez, after entering a title as kind "Vacant" because v1's
form offered it:
- "Vacancy is only per fight, once the title is won, it's not vacant
  anymore."
- "Active" is not a status either: the only real status is interim.
- Silver, Diamond and the like are regions, "world silver" or "world
  diamond".

So a title is body, area, class and an `interim` flag, unique on the four.
The free-text `status` column is gone. When neither side is the champion
coming in, the holder is vacant, per bout (`bout_title.holder_side`), and
the form says so ("vacant (neither is champion)"). The new-title form asks
for body, area (with "World, World Silver, European…" as its hint) and an
Interim checkbox, and says that vacancy is set per fight. Interim and any
area combine freely, since whether an interim silver belt exists does not
matter to the model.

Migration 003 converts what is stored, reading kinds in any case and
spacing:
- Active, Vacant or no kind becomes regular.
- Interim sets the flag. "Interim Silver" sets it and puts Silver in the
  area.
- Any other kind is appended to the area, or becomes the area when that is
  blank.

Rows that come out the same belt (body and area compared ignoring case and
spacing) are merged into the lowest id, and their bouts are repointed. A
bout that listed two of them keeps the one naming a holder over "vacant",
else its first. The v1 import maps v1's kinds the same way (IMPORT.md). The API takes
`interim: true/false`, regular when left out, and answers the stored 0/1,
as a bout's `is_draft` does. `status` is refused as an unknown field. To
rebuild `title`, the migration runner gained one switch: a file whose
first line is `-- migrate: rebuilds a referenced table` runs with foreign
keys off around its transaction, as SQLite documents, and every reference
is checked before commit.
**Rejected:** Keeping v1's free-text kind (Vacant then marks a belt rather
than a fight, so the belt splits into two titles once it is won). A fixed
list of kinds (the list is one item long). Keeping `status` beside the flag
and leaving the old column in place (two answers to one question).
**Why:** A belt has one history; whether anyone held it going into a fight
is a fact about that fight. The form said "Kind (Active, Interim…)" and
explained nothing, so the user did what v1 taught.

### D43 · 2026-11-07 · The fighter form finds or adds; a fighter found keeps the record, takes tonight's details
**Decision:** Erez, scoring at ringside, often knows a fighter's name only
once the fight is under way, so he cannot know yet whether they are in his
list. The fighter form opened from the bout form, and "New fighter" on
`/fighters`, is therefore find-or-add. The bout form offers "+ Fighter
(new, or from your list)" under each side before anything is typed, and
it opens the form blank. Details go in in any order, the name last if
need be.
- As the name is typed, the form lists the fighters it could be ("Use …").
- Using one, or saving a name that is exactly one fighter's (`namedFighters`),
  takes that fighter. The same name shared by two fighters asks which.
- A fighter taken from the list keeps their **stored record**. The weight,
  unit, colours and nickname typed tonight replace the stored ones, and
  anything left empty keeps what is stored (`updatesForExisting`). A unit
  counts only with a weight. A weight typed with the unit never touched
  is read in that fighter's own unit (`readDetails`), so "100" for a
  fighter kept in kg is 100 kg. In Erez's words: "just because he was
  129lbs wearing white a year ago, doesn't mean they are now the same
  weight". The card's snapshot is taken at the first save of the card
  (SPEC §7), so tonight's details reach a card not yet scored; one already
  scored keeps the snapshot it has.
- The bout's other side is never offered or taken. A name that is the
  other fighter's is refused, so their details cannot be written over
  (`fighterFor`).
- Editing a fighter into a name that is someone else's is refused, with a
  pointer to merge, since it would make two fighters of one name.
- A new fighter is made only when nobody has the name. The name is
  required, and the form says so in plain words. A fighter without a name
  is not a thing, by Erez's word.
**Rejected:** v1's way, which loaded the stored fighter over what had been
typed (the issue Erez named: a year-old weight and colours came back).
Taking the record typed off the broadcast (the app keeps the record fight
by fight; a correction is a deliberate edit, D28). Asking each time
whether to keep or take (Erez chose: keep the record, take the rest).
Saving a fighter with no name, to name later.
**Why:** At ringside the details come before the name. The list must not
grow a second copy of a fighter because the form was opened before the
scorer knew who it was.

### D44 · 2026-11-07 · The fighter form is a place, not a chute: finding a fighter keeps it open (reopens the exit in D43)
**Decision:** After Erez's run of the D43 form at ringside. He typed the
weight, colours and record off the announcement, then the first name, and
the form changed under him; Escape, the key that dismisses a list, closed
the dialog with everything typed; Cancel did the same; and "Use" wrote to
the fighter and closed before he had seen that the record announced
(19-1, 7 KOs) was not the one stored (18-1, 6 KOs). v1's form had one way
to finish and one to abort, and picking a match turned it into that
fighter's edit form; its one flaw was loading the stored fighter over what
was typed, which D43 fixed by making the match an exit. This entry keeps
D43's rule for the details and takes v1's shape back:
- Only Save ends the form. Picking a match (`bind`), or saving a name that
  is exactly one fighter's, makes the form that fighter's and keeps it
  open: the title is their name, a status line says they are in the list
  with their record, and "Not them" makes it a new fighter's again with
  the name and record as typed and the details as they stand.
- On a find (`fieldsOnFound`, `front/entry.ts`): their name goes in the
  name boxes; nickname, colours and weight stay as typed, an empty box
  shows the stored value as its placeholder and keeps it (D43); the unit
  shown is theirs unless one was chosen; the record boxes take their
  stored record, and the record typed is kept beside them, "You typed
  19-1-0 (7 KOs). Use it", when it differs and is not all zeros. A change
  to the record boxes is a correction (D28). Save sends the name and
  record only where changed and the details by D43 (`patchForFound`);
  nothing changed sends nothing.
- The matches drop down over the row below the name instead of pushing
  the fields; arrows move, Enter takes, Escape closes the list and nothing
  else; typing a name opens it again. The status line is always there, so
  the form does not jump when it changes.
- Cancel and Escape ask "Discard what you typed?" when the form is dirty,
  in the dialog base (`DialogForm.dirty`), so the bout form asks too; the
  event, deduction and decision forms do not define dirtiness yet.
**Rejected:** The match as an exit (D43's "Use", which saved and closed
unseen). Binding as the name is typed when it is exactly one fighter's
(the boxes would change mid-word, and "Joe Smith" would bind on the way to
"Joe Smithson"; D38 rejected choosing as you type for the same reason).
Taking the record typed over the stored one (D43; the app keeps it fight
by fight) or dropping it unseen (what the D43 form did). A separate "which
fighter?" step before the form (the name comes last, so the step would
come last too). A nested confirm dialog for Cancel (the question fits in
the action row, and a second modal over a modal is one too many).
**Why:** The form is where the fight's people are entered while the
announcement runs; it must stand still and lose nothing until the user
says so. Erez: "fix two things and break five others" is what the D43
form did to v1's flow.

### D45 · 2026-11-07 · How a contracted weight and a missed weight are stored (follows D26)
**Decision:** The shape of D26, built in
`tasks/contracted-weight-and-missed-weight.md`:
- A bout has `weight_class_id` or `contracted_weight`, exactly one, and the
  schema refuses neither and both (migration 004 rebuilds `bout`, since
  SQLite cannot drop the class's NOT NULL in place). "Instead of a class"
  is the task's own word.
- The contracted weight is pounds, a positive decimal, typed in pounds in
  the bout form and shown as "Contracted at 150 lbs". It has no unit
  column: contracts are quoted in pounds, and pounds is what everything
  converts through (D36).
- The missed-weight marks are `missed_weight_a` and `missed_weight_b`, 0 or
  1, true/false on the wire as `interim` is. They are not part of the
  as-of snapshot (the `a_*`/`b_*` columns), so taking or clearing a
  snapshot never touches them; they are what the user ticked, and change
  only when the user changes them.
- A PATCH that moves a bout between a class and a contracted weight sends
  both, one null. The bout as it would stand must have exactly one, else
  `400`, as a POST is.
- A title is fought for at its class's limit, so the bout form offers no
  title at a contracted weight and refuses one left on the line. The server
  does not check a title's class, as before.
- The TBRB rank in the snapshot is read from the bout's class (D32). A bout
  at a contracted weight has none, so the rank is null until
  `tasks/tbrb-rank-across-classes.md` decides which list counts.
**Rejected:** Allowing both a class and a contracted weight (the class
would say what the weight does not, and the two could disagree). A unit
for the contracted weight like the fighter's (no contract is quoted in
stone or kg on the cards Erez watches; one column is enough until one is).
A PATCH that clears the class on its own when only a weight is sent (a
field changing that was not sent). Clearing a side's missed-weight mark
when a draft's fighter is replaced, as its snapshot is (the form sends the
fighter and the tick together, so the clear would undo the tick).
**Why:** D26 settled what; this settles where, so the imports (tasks
10–11) can map onto it.

### D46 · 2026-11-07 · The class dropdown shows each limit, as v1 did
**Decision:** Erez, 2026-11-07, while D45 was being built: "it would be
nice to have weights themselves in the dropdowns like I had before". The
bout form's class list reads "Flyweight (112 lbs / 50.802 kg)", v1's
format, with the limits as migration 002 seeded them (`classText`,
`front/format.ts`). Heavyweight reads "Heavyweight (no limit)".
**Rejected:** v1's Heavyweight line, "200 lbs / 90.718 kg", which is
Cruiserweight's limit and which D17 removed. Rounding the kilograms to one
decimal (v1 showed them as stored).
**Why:** The limit is what the user checks the class against at
ringside; the name alone left the limit to memory.

### D47 · 2026-11-08 · A missed weight is noted quietly (supersedes D26 in part)
**Decision:** A side that missed weight gets "(missed weight)" after its
name on the card and under it on the scorecard, small, italic and in the
muted colour (`missedWeightNote`, `front/format.ts`); the fighter card
(task 09) notes it the same way. This replaces D26's "shown prominently". The bout form asks
on one plain line, "Missed weight:" and a tickbox per fighter, instead of
a bordered box with a heading. What is stored and how it is marked (D26,
D45) do not change.
**Rejected:** The yellow badge in bold capitals that D45's build gave it,
and the bordered box in the form. Both were made to stand out, as D26
asked.
**Why:** Erez, 2026-11-08, after trying it in the browser: a missed
weight comes up once every month or two, so it need not be that
prominent. A note keeps it seen on the rare bout that has one, without
the form asking about it louder than about the class or the rounds.

<!-- Compiled from tasks/ by scripts/compile-record.mjs. Do not edit below this line by hand. -->

## D48 · 2026-11-14 · Decisions and the plan are compiled from the task files

**Decision** — Upgrade to the 2026-11-11 runbook (0.4.0). `docs/DECISIONS.md` and `docs/PLAN.md` are compiled by `scripts/compile-record.mjs` (`deno task record`) before every commit; a decision is written under `## Decisions` in the task file of the work that made it. D1–D47 stay above the marker as the file's hand-written head, with their numbers. The plan's hand-written step table gives way to the compiled steps; its out-of-order list stays, frozen, in the plan's introduction, and later placements are stated in the decision that makes them. This upgrade is recorded here in task 00, the task that carried out the first adoption.
**Rejected** — Keeping both files hand-written (the old runbook); moving D1–D47 into task files and renumbering them; turning the out-of-order list into decision lines, which the compiler has no section for; a separate `tasks/unities-0.4.md`.
**Why** — One record: status and decisions are derived from the task files and cannot drift from them. Old numbers are cited all over the code and docs (`D26`, `D47`), so they must not move. The strict staging is unchanged; a commit is also the merge, so it carries the compiled files. Recorded 2026-11-14.

Source: [tasks/00-skeleton.md](../tasks/00-skeleton.md)

## D49 · 2026-11-14 · The plan as it stood

**Decision** — The milestones and the not-in-scope list of `docs/PLAN.md` as they stood on 2026-11-14, copied as written so the compiled plan carries them. The D40 paragraph on v1 is carried as a not-in-scope line.
**Rejected** — Rewording them in the move.
**Why** — The upgrade converts the plan's form, not its content.
Milestone: After 05: the data model is proven. A bout can be created, scored, stopped in round 2 with a knockdown, finalised, and both fighters' records move once and atomically — all over HTTP against a real database, with the snapshot intact. Nothing after this is worth building if this fails.
Milestone: After 08: the app can replace v1 for a fight night, standalone on the laptop. The design is still the programmer's own.
Milestone: After 11: the database holds every fight watched since Nov 2021.
Milestone: After 14: the chamber on Atrium is the one in use, with all the data in it.
Milestone: After 15: phase 1 complete; the project goes quiet.
Not in scope: What happens to v1 is not a step or a milestone here. Whether it keeps running, stops, or goes with its data kept is Erez's call, outside this plan, and nothing in it waits on that (D40).
Not in scope: Mobile layout (D9).
Not in scope: Public access (D2).
Not in scope: Charts and trajectories.
Not in scope: Service worker (D10).
Not in scope: Playwright (D11).
Not in scope: Automated TBRB history from archive.org.
Not in scope: Other ranking bodies.
Not in scope: Phase 2 is not planned here.

Source: [tasks/00-skeleton.md](../tasks/00-skeleton.md)

## D50 · 2026-11-14 · The record compiler gets a test under tests/, and the test task may run deno

**Decision** — `tests/record.test.ts` runs `scripts/compile-record.mjs --check` against a fixture in `tests/fixtures/record/` shaped like this repo (a hand-written head ending at `### D47`) and asserts that the first decision from a task file is `D48` and that the plan derives each step's status. `deno task test` gains `--allow-run=deno`, and nothing broader.
**Rejected** — Committing the upgrade with `--no-verify` as an adoption exemption (as `9785b17` was); widening the test task to `--allow-write` so the test could compile into a temporary directory.
**Why** — `scripts/` is source here, so the gate asks for a change under `tests/`; the gate's own tests live in `.claude/hooks/` and do not count. The one thing about the compiler that is specific to this repo is that it must read the hand-written `### D<n>` head and continue from it; that is worth a test of its own, and a fixture checked with `--check` needs only read and run.

Source: [tasks/00-skeleton.md](../tasks/00-skeleton.md)

## D51 · 2026-11-14 · A record is new when its body is, not its heading

**Decision** — `check-unit.mjs` counts a `## What was done` or `## Review` section as added by the scene when one of its body lines is added (`isNew`), not when its heading line is. A test in `.claude/hooks/check-unit.test.mjs` pins it: appending a record to a file that already holds an unreviewed one asks only the new one for a reader.
**Rejected** — Appendix A as written, which matches the heading line; adding `Reviewed by:` lines to the two 00 records of 2026-10-31 and 2026-11-02, which nobody read cold.
**Why** — Every `## What was done` heading reads the same, so appending one made each earlier record in the file count as new and be refused for want of a reader. Every task here with an earlier record would hit it on its next record. This is a local deviation from the 0.4.0 master; the fix belongs in the master too.

Source: [tasks/00-skeleton.md](../tasks/00-skeleton.md)

## D52 · 2026-11-15 · Claude Code is the only agent here; no Codex binding

**Decision** — Upgrade to the 2026-11-15 runbook (0.5.1) without its 4.10. Erez works here with Claude Code alone, so the instructions stay in `CLAUDE.md`, and there is no `AGENTS.md` and no `.codex/`. What 0.5.x adds for every repo is installed: `docs/reviewer.md` as the cold reader's brief, the new strict paragraph in `CLAUDE.md`, and the gate's `--codex` flag with its three tests. The flag stays in the script even though nothing here passes it.
**Rejected** — Installing 4.10 in advance (moving `CLAUDE.md` to `AGENTS.md`, adding `.codex/hooks.json` and the reader agent), since it would be a binding nobody runs and so could never be verified (Phase 6, step 8). Leaving the `--codex` code and its tests out of the script.
**Why** — Erez answered the runbook's agent question, which repos adopted before 0.5.0 were never asked, on 2026-11-15: Claude Code only. Keeping the script equal to Appendix A, plus this repo's block and D51, keeps the next upgrade a diff against the master and not a merge. If someone starts working here with Codex, that is a new decision superseding this one, and a re-run installs 4.10.

Source: [tasks/00-skeleton.md](../tasks/00-skeleton.md)

## D53 · 2026-11-15 · Imported TD and T bouts are rejected to the list

**Decision** — A `TD` or `T` bout from the sheet or from v1 is not imported. It goes on the rejects report, and Erez enters it by hand with its last round scored as D22 requires. This answers the question D22 and IMPORT.md left open.
**Rejected** — Importing that round as 10–10 with a note (it passes §1 but guesses a score); importing it 0–0 as v1 stored it (the card then fails §1 if it is ever saved again).
**Why** — Erez, 2026-11-15: reject to the list. Claude's reason: the sheet's cell for that round holds a time or a `KO`/`TKO` marker, not a score, so anything imported would be invented, and IMPORT.md promises that nothing is guessed.

Source: [tasks/questions-2026-11-03.md](../tasks/questions-2026-11-03.md)

## D54 · 2026-11-15 · A 9/9 round in the sheet is rejected to the list

**Decision** — A sheet round with no 10 on either side (`9`/`9`) is rejected to the list. Erez fixes the sheet or enters that round by hand. D24's knockdown default for rounds under 9 is unchanged. This answers the question D24 left open.
**Rejected** — Scoring it 10–10 less one point each (it passes §1 but changes who won the round); scoring it 10–9 to one side by some rule.
**Why** — Erez, 2026-11-15: reject to the list. Claude's reason: the sheet doesn't say which side won the round, and that can't be read from anything else.

Source: [tasks/questions-2026-11-03.md](../tasks/questions-2026-11-03.md)

## D55 · 2026-11-15 · A retirement is a TKO at 3:00 of the round it followed, and that round is scored (supersedes D20 and D22 in part)

**Decision** — There is no `RTD` code. A corner retirement after round X is entered as a `TKO` at 3:00 of round X, and a TKO at 3:00 has its result round scored (10–9, 9–10 or 10–10) like any other round and ends the card there. Any other TKO keeps D20's 0–0 stoppage round. The importers map v1's and the sheet's `RTD` and `RET` to that shape. Claude added three things to Erez's answer: `RET` (the sheet's other spelling) maps the same way; an imported retirement with no score for round X (v1 stored it 0–0) is rejected to the list, as D53 does for a TD; and the work goes under `tasks/retirement-is-a-tko.md`, before task 10, so the importers map onto it.
**Rejected** — Keeping RTD as a code of its own; keeping round X 0–0 as D22's interim had it; entering a retirement as a TKO in round X+1 at 0:00, which would have kept the rules free of a special case (offered, and not chosen).
**Why** — Erez, 2026-11-15, choosing from the options put to him: score round X, fold RTD into TKO, and enter it as a TKO at 3:00 of round X. The question gave the reason: round X was fought in full and judged. Claude's reading of the rule: a 3:00 TKO is the one stoppage whose round was completed, so it is the one that is scored. This replaces D20's "this holds whichever round convention is used for an RTD" and D22's interim "an RTD is treated like a TKO: its result round is 0–0".
Supersedes: D20, D22

Source: [tasks/questions-2026-11-03.md](../tasks/questions-2026-11-03.md)

## D56 · 2026-11-15 · An event with finalised bouts still can't be deleted

**Decision** — SPEC's rule stands: `DELETE /api/events/:id` answers `409` while any of its bouts is finalised. To delete such an event, each finalised fight is deleted through D23's guarded flow first, then the event.
**Rejected** — Running D23's guarded flow from the event, with one reset-or-keep choice for all its finalised bouts.
**Why** — Erez, 2026-11-15: keep refusing. The option put to him said it is rare, and that the fights can be deleted first, each through its own guarded flow. This answers the question D23 left open.

Source: [tasks/questions-2026-11-03.md](../tasks/questions-2026-11-03.md)

## D57 · 2026-11-15 · A kept result is stored as a per-fighter adjustment

**Decision** — "Delete and keep the records" (D23) stores the kept result as a per-fighter adjustment. `scripts/recompute-records.ts` (D13), when it is written, adds each fighter's adjustments to what it rebuilds, so a kept result survives a recompute. This answers the question D23 left open. Claude added the shape, for `tasks/kept-result-is-stored.md` to build before task 14: the adjustment's five counts (won, lost, draws, nc, kos), written in the delete's transaction, and moved to the target by a merge (D31).
**Rejected** — Storing nothing and letting a recompute undo the keep (the interim).
**Why** — Erez, 2026-11-15: store an adjustment. Claude's reason: a keep is a deliberate choice made in a guarded dialog, and a rare maintenance script shouldn't quietly reverse it.

Source: [tasks/questions-2026-11-03.md](../tasks/questions-2026-11-03.md)

## D58 · 2026-11-15 · A TBRB list dated the fight day counts, and no list is too old

**Decision** — D25's interim becomes the rule: a bout's standing is read from the last list dated on or before the fight date, however old that list is. This answers the two questions D25 left open.
**Rejected** — Only lists strictly before the fight day; an age limit (six months was the one offered) past which the fighter shows as "no ranking available".
**Why** — Erez, 2026-11-15: same day counts, no limit. Claude's note: the gap from April 2024 is then closed by back-filling the history (task 13), not by hiding old lists.

Source: [tasks/questions-2026-11-03.md](../tasks/questions-2026-11-03.md)

## D59 · 2026-11-15 · A bout's TBRB standing comes from the bout's class only; a contracted-weight bout shows none

**Decision** — A fighter's standing for a bout is read only from the list of the bout's weight class: a super-middleweight champion fighting at light heavyweight is unranked for that fight. A bout at a contracted weight (D26) has no class to read, so it shows no TBRB standing for either fighter and stores none in the snapshot. Claude added that this isn't D25's rejected "unknown" standing: the lists are known, but no class applies. This answers the questions D32 and D45 left open. The code from task 05 already reads the rank this way (tested with this decision); tasks 12 and 13 must keep it.
**Rejected** — The fighter's rank in whatever class they are listed in, with that class named; for a contracted weight, also the lightest class whose limit is at or above the weight (Claude offered both options).
**Why** — Erez, 2026-11-15: the bout's class only, and no ranking at a contracted weight. Claude's reading: a ranking says where a fighter stands in a division, and a fight outside it, or at a weight that belongs to no division, isn't fought from that standing.

Source: [tasks/tbrb-rank-across-classes.md](../tasks/tbrb-rank-across-classes.md)

## D60 · 2026-11-15 · Migration 005 rebuilds the bout table to drop RTD from its check

**Decision** — `server/migrations/005-retirement-is-a-tko.sql` rebuilds `bout`, as 004 did, so that its `decision_type` check no longer lists `'RTD'`, and converts the stored RTDs in the same copy.
**Rejected** — Converting the rows with an `UPDATE` and leaving `'RTD'` in the check, which would avoid a rebuild but let the database take a code the rules no longer know.
**Why** — SQLite can't change a check in place. The schema states what the app accepts, as it does for every other code (§5), so the rebuild is worth its cost, and 004 already showed the way.

Source: [tasks/retirement-is-a-tko.md](../tasks/retirement-is-a-tko.md)

## D61 · 2026-11-16 · A merge adds the duplicate's kept results to the target's record

**Decision** — A merge (D31) counts each of the duplicate's kept results like one of its finalised fights: added to the target's record, and its `record_adjustment` row moved to the target. The preview says how many (`kept_results`), and the merge dialog names them. Claude's choice, made while building the box that moves the adjustments.
**Rejected** — Moving the adjustment rows without adding them to the target's record, which is all the acceptance box asked for.
**Why** — The duplicate's typed-in record, which holds the kept result, is dropped by a merge (D28). Moving only the row would leave the result out of the target's stored record but in what a recompute rebuilds for it, so the two would disagree and a recompute would change the record. Adding it keeps them equal, as D31 does for finalised fights.

Source: [tasks/kept-result-is-stored.md](../tasks/kept-result-is-stored.md)

## D62 · 2026-11-16 · A kept result names the opponent, and a merge refuses two who met in a kept fight

**Decision** — Each `record_adjustment` row also stores the opponent (`opponent_id`). A merge is refused (`409`, "fought each other") when the duplicate and the target have a kept result between them, as it is refused when they have a bout between them. A merge repoints the duplicate as opponent too. Claude's choice, answering the cold reader's finding below.
**Rejected** — Leaving the opponent out, so that a merge could add the duplicate's side of a kept fight against the target to the target's record, which already counts the target's own side; skipping such rows in the merge instead of refusing, which would merge two fighters who fought each other.
**Why** — D31 already holds that two who met are two people. A deleted fight whose result was kept still happened, and the record still counts it, so the same rule applies. Without the opponent the merge cannot tell which kept results are against the target.

Source: [tasks/kept-result-is-stored.md](../tasks/kept-result-is-stored.md)

## D63 · 2026-11-16 · The sheet's text colour gives a deduction's reason: red a foul, blue or none a knockdown

**Decision** — In a round that has a 10, a cell under 9 has base 9 (D24), and the cell's text colour gives the reason for each point below it. Red text is a foul. Blue text is a knockdown. No colour keeps D24's knockdown default, with its `reason assumed (import)` note. Claude added the rest:
- A foul's deduction has reason `other` and the note `foul (red in the sheet)`, since the sheet doesn't say which foul.
- A blue knockdown has no "assumed" note, since Erez marked it.
- Every point in a red 7 counts as a foul, since one cell's points can't be split between reasons.
- Colour on a 10, a 9 in a round that has a 10, or an `x` means nothing and is ignored. So is a row's green background, which covers all 23 columns of a row and highlights it.

A round with no 10 is D65's.
**Rejected** — Importing every deduction as a knockdown and dropping the colour (D24's fallback, which applied only if there was no scheme); reading blue as a foul or as no information.
**Why** — Erez, 2026-11-16: red text was a foul, no colour a knockdown. Asked about the blue cells the read turned up, he said blue was a knockdown. This fills the case D24 left open ("if the colours turn out to tell a knockdown from a foul").

Source: [tasks/sheet-deduction-colours.md](../tasks/sheet-deduction-colours.md)

## D64 · 2026-11-16 · The colours are read once from the .numbers file by a JavaScript for Automation script, beside the CSV

**Decision** — The colours come from a one-off JavaScript for Automation script, run with `osascript` on macOS with Numbers installed, against a copy of `docs/reference/boxing.numbers`. It writes `data/import/sheet-colours.csv` (gitignored, like `sheet.csv`) with one line per coloured round cell: `row,round,colour,boxer`.
- `row` is the Numbers table row, counting the header as row 1, which is the line number in `sheet.csv` when it is exported with its header.
- `colour` is `red` or `blue`.
- `boxer` is the cell's `Boxer Name`, so the importer can check that the row landed on the same fighter.

The CSV stays the source of every value, so D8 stands. Task 11 builds the script beside the importer. The importer refuses to run without the colours file, because without it every foul would quietly become an assumed knockdown.

Erez approved reading the colours this way on 2026-11-16 ("Yes, read them", to: may I read them with a one-off script, opening Numbers). The file, its format, the row matching and the refusal are Claude's.
**Rejected** — Erez adding a column to the sheet by hand before the export (offered, not chosen); parsing `.numbers` directly (D8); exporting to `.xlsx` and reading it with a parser library, a dependency; falling back to D24 for every cell when the colours file is missing.
**Why** — It adds no dependency and needs no hand marking, and it runs once, like the CSV export. It was already run once, on 2026-11-16, for the counts in `tasks/sheet-deduction-colours.md` and `docs/IMPORT.md`.

Source: [tasks/sheet-deduction-colours.md](../tasks/sheet-deduction-colours.md)

## D65 · 2026-11-16 · A round with no 10 and one side in red is that side's round, less a foul

**Decision** — A sheet round with no 10 on either side, and exactly one side's cell in red text, is imported as the red side's round: points 10, less one foul deduction per point below 10. The other side is 9 less its deductions, with their reason from D63. A round with no 10 and neither side red, or both red, is still rejected to the list. Claude added three parts to Erez's answer, which was about 9–9: the reject when both or neither side is red, the 10-based arithmetic, and the `9`/`8` case (Ryan Garcia's red 9 against Devin Haney's uncoloured 8 in round 7), which follows the same reading.
**Rejected** — Keeping D54's rejection for every round with no 10 (offered, not chosen).
**Why** — Erez, 2026-11-16: import them. Claude's reason: the red marks who was docked, and so who won the round, which D54 said the sheet couldn't tell. In the sheet as read, 15 rounds come in this way, as counted in `tasks/sheet-deduction-colours.md` and `docs/IMPORT.md`.
Supersedes: D54

Source: [tasks/sheet-deduction-colours.md](../tasks/sheet-deduction-colours.md)

## D66 · 2026-11-19 · The compilers in scripts/ do not take the runbook's licence line yet

**Decision** — The 0.5.5 licence comment goes into the two hook files only. `scripts/compile-record.mjs` and `scripts/compile-changelog.mjs` stay as they were. That comment is the only change 0.5.5 makes to them, and they will take it the next time a scene changes them for a reason a test can show.

**Rejected** — Adding the line now together with a `tests/` change made only to satisfy the gate, which would be a test of nothing. Widening the `test` role so the change passes, which would loosen the gate for every later scene to fit one comment.

**Why** — The gate counts `scripts/` as source and wants a test with any source change (D50 put the compiler's test under `tests/`). A comment changes no behaviour, so nothing honest can test it. The comment is the author's own licence notice on code he wrote, so leaving it out loses nothing.

Source: [tasks/00-skeleton.md](../tasks/00-skeleton.md)

## D67 · 2026-11-19 · The compilers take the licence line, and this one commit goes past the gate

**Decision** — `scripts/compile-record.mjs` and `scripts/compile-changelog.mjs` take the runbook's licence line as their second line, as the hook files did. The change has no test and no doc line. Erez commits it himself with `--no-verify`, once. The gate itself is unchanged.

**Rejected** — Keeping D66, which held the line back for want of a test that a comment cannot have. Teaching the gate that a comment-only diff is not a source change, which would add a local deviation to the gate for one comment.

**Why** — A licence comment changes no behaviour, so a test of it would test nothing, and no doc describes it. The gate wants both with any `scripts/` change, and the compiled `docs/DECISIONS.md` does not count as a doc. Bypassing the gate once, by Erez's own hand, costs less than changing the gate for every later scene.

Supersedes: D66

Source: [tasks/00-skeleton.md](../tasks/00-skeleton.md)

## D68 · 2026-11-19 · The fighter card is its own task file, under 09

**Decision** — The card is built and recorded in `tasks/fighter-card.md`. Task 09 keeps its four acceptance boxes, and its second one is ticked when 09 closes.
**Rejected** — Appending a `## What was done` to `tasks/09-design-pass.md` for the card alone.
**Why** — A task file with a *What was done* section is done (tasks/README.md), so the plan would call 09 done while the restyle of the other pages and Erez's check in the browser are still open.

Source: [tasks/fighter-card.md](../tasks/fighter-card.md)

## D69 · 2026-11-19 · Titles held are worked out from the bouts watched

**Decision** — A fighter holds a title when the last finalised bout that had it on the line left it with them. The winner of a finalised bout takes every title on the line. A draw or a no contest leaves each title with the side that brought it in, and a vacant title stays vacant. Bouts are taken in fight order: event date, then card order. Every finalised bout with that title counts, whoever fought in it. It is a pure rule, `titlesHeld` in `server/rules/titles.ts` (SPEC Scoring §8).
**Rejected** — A stored current holder per title, which nothing writes and the import could not fill. Reading only the fighter's own bouts, which would still show a belt they had lost in a fight between two others, or vacated before one.
**Why** — The app knows titles only through the fights watched. The card says "as witnessed", as the fight list does. A title lost or vacated off-screen still shows until a bout with that title is watched.

Source: [tasks/fighter-card.md](../tasks/fighter-card.md)

## D70 · 2026-11-19 · One read endpoint for where a fighter stands

**Decision** — `GET /api/fighters/:id/standing` answers `{titles: [title_id], tbrb: [{weight_class_id, rank, snapshot_date}]}`: the titles held (above), and the fighter's rank on each class's latest TBRB list that names them. A class whose latest list does not name them is left out, which is unranked (D25).
**Rejected** — Building `GET /api/tbrb/fighters/:id` (the rank history, task 12–13's) early for the card. Adding the standing to `GET /api/fighters/:id`, whose shape the fighters page, the forms and the merge read.
**Why** — The card needs the current standing, not the history. The other endpoints stay as they are. Before task 12 there are no lists, so `tbrb` is empty and the card says so.

Source: [tasks/fighter-card.md](../tasks/fighter-card.md)

## D71 · 2026-11-19 · The card reads the event dates from the events list

**Decision** — The card loads `GET /api/events` and joins each bout to its event's date, as a page joins ids to names from the reference lists (D34).
**Rejected** — Adding the event date to `GET /api/fighters/:id/bouts`.
**Why** — The data is already served, and the bout's wire shape is shared by every page.

Source: [tasks/fighter-card.md](../tasks/fighter-card.md)

## D72 · 2026-11-19 · No webfont yet; the card's styles are its own

**Decision** — The card's display type is a system condensed stack (`Avenir Next Condensed`, `Helvetica Neue` condensed, `Arial Narrow`), and its colours are custom properties scoped to `.fighter-card` in `front/style.css`. The other pages do not change.
**Rejected** — Loading Barlow Condensed and Inter from Google Fonts, as the design reference does. Changing the `:root` properties now.
**Why** — A webfont is a new dependency, and needs a row in SPEC's Stack table. Whether to add one is the restyle's call, for every page at once. Until then, scoping keeps the restyle's "no behaviour change" box about the other pages true.

Source: [tasks/fighter-card.md](../tasks/fighter-card.md)

## D73 · 2026-11-19 · From the design, what the card leaves out

**Decision** — Colours are shown as the words typed, not as swatches. A title held has no "won on" date or count of defences. Wins and losses are squares in the "As witnessed" row: filled for a win, open for a loss, grey for a draw, dashed for a no contest.
**Rejected** — Parsing the colour words into swatches. Counting defences from the bouts watched.
**Why** — `colors` is free text ("Blue/Yellow"). A count of defences from the fights watched would be wrong whenever one was missed, and the design's README already lists both as open.

Source: [tasks/fighter-card.md](../tasks/fighter-card.md)

## D74 · 2026-11-19 · "Champion" above the name means a title held as witnessed

**Decision** — The card puts a "Champion" chip above the name when the fighter holds at least one title as witnessed (§8), whatever the belt, interim included. A TBRB champion (rank 0) shows as "Champion" in the TBRB panel, and does not get the chip on its own.
**Rejected** — Showing the chip for a TBRB rank 0 as well. Showing it only for a regular belt.
**Why** — The chip follows the titles panel under it, so the two always agree. TBRB's champion is a ranking, and the panel already says it. Which belts count as "real" is not something the app records.

Source: [tasks/fighter-card.md](../tasks/fighter-card.md)

## D75 · 2026-11-19 · A side that missed weight can neither take nor keep a title

**Decision** — In §8, where a bout would leave a title with a side marked as having missed weight, the title goes vacant instead. That covers a heavy winner, and a heavy holder who wins, draws or ends in a no contest. A heavy holder who loses loses the belt to a challenger who made weight. `holderAfter` reads `missed_weight_a/b` from the bout.
**Rejected** — Ignoring missed weight, so the winner always takes the belt and the holder keeps it on a draw.
**Why** — Erez, 2026-11-19, asked when the cold review of tasks/fighter-card.md found the gap: "No, it goes vacant". A fighter who misses weight is not eligible for the belt. The mark is the user's, never computed (D26), so the rule reads only what was ticked.

Source: [tasks/fighter-card.md](../tasks/fighter-card.md)

## D76 · 2026-11-19 · The scorecard's columns are mirrored around the round

**Decision** — Side A reads total · ded · points, the round number sits in the middle, and side B reads points · ded · total. The two points boxes of a round sit side by side. Focus still moves across, then down, by `nextBox` (D39), which looks boxes up by round and side, not by position.
**Rejected** — v1's order, points · ded · total on both sides, with the round number first.
**Why** — Erez, 2026-11-19, on the design canvas: "Keep it mirrored". A round's 10 and 9 read next to each other. One thing does move: Tab from side A's points box now reaches side B's points box first, because A's deduction button comes before its points box.

Source: [tasks/restyle-scorecard.md](../tasks/restyle-scorecard.md)

## D77 · 2026-11-19 · The fighters' headers become marquees above the card

**Decision** — Each side's header leaves the table and becomes a marquee above it. The corner, with a "Champion" chip when the side brought a belt in, comes first. Then the name and nickname, the belts by name, and a missed weight noted quietly (D47). Then the record (`recordText`'s "22-1-0 (16 KOs)") and TBRB rank (`rankText`) on the night, and the weight and colours from the snapshot. The corner colour stays on each side's column header, as a bar over its three columns.
**Rejected** — The design's "16 KO" and "No. 2". Keeping the header inside the table.
**Why** — The app says a record and a rank one way everywhere (`format.ts`), and the fighter card already does. The weight and colours are in the snapshot, and Erez describes the marquees as where the fighters' stats at the start of the fight sit. The record, rank, weight and colours appear only once the first save has taken the snapshot, as before.

Source: [tasks/restyle-scorecard.md](../tasks/restyle-scorecard.md)

## D78 · 2026-11-19 · The page's actions move to a bar at the top

**Decision** — The crumb back to the event, then "Save progress", "End bout" and the save line (or "Change decision" and "Reopen scoring" once final) sit in one bar above the marquees. The buttons, their words and their order, and so the Tab order, are unchanged. A finalised card adds a "Final" label before its buttons. The page's `h1`, both names, becomes visually hidden, because the marquees show the names large; screen readers still get it.
**Rejected** — Leaving them under the card.
**Why** — With twelve 64px rows the card is taller than the window. A button under it would be off-screen while scoring.

Source: [tasks/restyle-scorecard.md](../tasks/restyle-scorecard.md)

## D79 · 2026-11-19 · A deduction says why, in words as well as colour

**Decision** — A deduction box shows `−N`, then "KD" in blue when any of that spot's deductions is a knockdown, and "FOUL" in red when any is another reason. The "?" of a reason assumed on import stays. `deductionKinds` in `front/scorecard.ts` says which.
**Rejected** — Colour alone. The reason's full name.
**Why** — It matches the Numbers sheet (D63) and the design, and the words carry it without the colour. The full reason is in the dialog the box opens.

Source: [tasks/restyle-scorecard.md](../tasks/restyle-scorecard.md)

## D80 · 2026-11-19 · A finalised card shows the judges

**Decision** — Once final, a black band under the marquees gives the result (`resultText`, with `resultLabel` as its tooltip), each judge's card that was typed, and my card from the running totals when a round was scored.
**Rejected** — The result in the subtitle only, as before.
**Why** — The judges' cards are kept with the result (D41), and the page never showed them. Seeing mine beside theirs is the point of the finished card.

Source: [tasks/restyle-scorecard.md](../tasks/restyle-scorecard.md)

## D81 · 2026-11-19 · The design's look is shared, scoped by page

**Decision** — The design's colours move from `.fighter-card` into one set of custom properties (`--ds-*`), given to `.fighter-card` and `.bout-page`. Each restyled page adds its class to that rule. The scorecard's old rules in `front/style.css` give way to rules scoped to `.bout-page`. `main` widens to 80rem only when it holds a `.bout-page`. There is still no webfont (D72).
**Rejected** — Changing `:root` and `main` for every page now. A second copy of the colours.
**Why** — The events and fighters pages are not restyled yet and must not change. One set of properties keeps the restyled pages in step.

Source: [tasks/restyle-scorecard.md](../tasks/restyle-scorecard.md)

## D82 · 2026-11-19 · Not in this restyle: blind scoring

**Decision** — The design's option to hide every total until the end is not built.
**Rejected** — Building it with the restyle.
**Why** — It is new behaviour, and the restyle is to change none. It stays an open choice in `docs/reference/design/README.md`.

Source: [tasks/restyle-scorecard.md](../tasks/restyle-scorecard.md)

## D83 · 2026-11-20 · An events row shows the date and the location, not the main event or the bout counts

**Decision** — Each event's row gives the day, the month and the location. The design's main event ("Arce vs Okafor"), the number of bouts and how many are not final are not shown.
**Rejected** — Adding the main event and the counts to `GET /api/events` with this restyle.
**Why** — `/api/events` returns a date and a location, and this restyle is to change no behaviour (09). The design README leaves those columns as an open choice; they would be a change to the API with its own tests, a task of its own if Erez wants them.

Source: [tasks/restyle-events.md](../tasks/restyle-events.md)

## D84 · 2026-11-20 · The location is shown as typed, not split into city and venue

**Decision** — The location is one line, as it was typed, in the design's city style.
**Rejected** — The design's city over venue, split at a comma.
**Why** — Locations are not typed one way: the Numbers sheet has venue first and city second, split by `.` or `,` (IMPORT.md, `Date/Location`), so a split would put the venue where the city goes.

Source: [tasks/restyle-events.md](../tasks/restyle-events.md)

## D85 · 2026-11-20 · Each event is one link, the whole row

**Decision** — An event row is a single link to its card, holding the day and month (in a `time` element whose title is the full date) and the location; the list is an ordered list, newest first. Tab still stops once per event.
**Rejected** — The table, with the link on the location only.
**Why** — It is the design's row, and the whole row being the target is easier to hit. The year is in the row above, so the full date is in the `datetime` and the title, not on the row.

Source: [tasks/restyle-events.md](../tasks/restyle-events.md)

## D86 · 2026-11-20 · The page's figures come from the list it already loads

**Decision** — "N nights watched since Mon YYYY" counts the events and takes the month and year of the earliest (`watchedSince`). A year's marks are one square per event, filled while the year is open, hidden from the screen reader, which gets "N events". The month is three capitals from a fixed list (`dayAndMonth`).
**Rejected** — Counting on the server. The locale's short month name.
**Why** — Every event is a night watched (SPEC), and the page has every event. Some locales give September as "Sept".

Source: [tasks/restyle-events.md](../tasks/restyle-events.md)

## D87 · 2026-11-20 · The events page joins the shared look

**Decision** — `.events-page` joins `.fighter-card` and `.bout-page` on the `--ds-*` properties, and `main` widens to 80rem around it as around the scorecard. Its rules are scoped to `.events-page` (`ep-`). The shared `.group`, `.count`, `table.list` and `.page-head` rules stay for the fighters and event pages, which are not restyled yet. The site header is not part of this restyle.
**Rejected** — Restyling the shared rules, or the header, now.
**Why** — As for the scorecard (its "shared, scoped by page" decision): pages not yet restyled must not change. The header is on every page, so it belongs to a restyle of its own.

Source: [tasks/restyle-events.md](../tasks/restyle-events.md)

## D88 · 2026-11-20 · The event card's rows set names without the nickname

**Decision** — A bout row shows each fighter's first and last name (`plainName`), set large in capitals, and the result and the belts' holders use the same names. The delete dialog's names keep `fighterName`, with the nickname.
**Rejected** — `fighterName` on the row, as before. The design's last name alone in the result.
**Why** — At the design's size, a nickname doubles the name's length and crowds the facing side. A last name alone is ambiguous on a card with brothers on it. The nickname is on the scorecard's marquee and the fighter card.

Source: [tasks/restyle-event-card.md](../tasks/restyle-event-card.md)

## D89 · 2026-11-20 · "Not final" goes under the result, and the counts come from the bouts

**Decision** — A row's result link says who won and how (`outcomeText`, which `resultText` now builds on), with "not final" on a line under it when the result is not final. A bout with no result shows "Score" as an outlined link, with no note. The head counts the bouts, those with no result ("to score") and those with a result not final (`cardCounts`), from the bouts the page already loads. A count of none is left out.
**Rejected** — "· not final" inside the link, as before. The design's "not scored yet" under "Score", which would be wrong for a bout scored in part.
**Why** — It is the design's row, and every figure is in the bouts the page has. `resultText` says the same as before, so the scorecard's band is unchanged.

Source: [tasks/restyle-event-card.md](../tasks/restyle-event-card.md)

## D90 · 2026-11-20 · The card stays a table, mirrored, with words in title case

**Decision** — The card is still a `table` (now `ec-card`), its columns the order, side A, "VS", side B (mirrored, its square after the name), weight · rounds · titles, the result, and Edit and Delete. The corner square has `role="img"` and says its corner, or "corner not recorded". The buttons read "Edit event", "Edit" and "Delete", as the design has them. The whole-row click, the result link and the four dialogs are as before.
**Rejected** — The design's rows of `div`s. Keeping "edit" and "delete" in lower case.
**Why** — A table keeps the columns and their headers for the screen reader. The words change case only; what each button opens is the same.

Source: [tasks/restyle-event-card.md](../tasks/restyle-event-card.md)

## D91 · 2026-11-20 · The events page loses its phone layout

**Decision** — The `max-width: 40rem` block restyle-events added to the events page is removed, and no restyled page has one.
**Rejected** — Keeping it.
**Why** — D9: laptop first, no mobile layout in phase 1. It went in with a line in that task's record but no decision, and Erez was told on 2026-11-20.

Source: [tasks/restyle-event-card.md](../tasks/restyle-event-card.md)

## D92 · 2026-11-20 · The styles the event card no longer uses go

**Decision** — With the card restyled, `.subtitle`, `table.card`'s rows, `.side`, `.corner` and the `table.list` `td.date`/`td.order` widths are removed from `front/style.css`; nothing renders them now. `.event-page` joins the shared `--ds-*` rule, `.muted`, `.visually-hidden` and the 80rem `main`; its own rules are `ec-`. `.record` and `.missed` stay for the forms and the scorecard, and the card's rows restyle them within `.event-page`.
**Rejected** — Leaving unused rules in the stylesheet.
**Why** — The stylesheet should hold what the pages render. Restyle-events had kept `td.date` for the pages still on it; none was.

Source: [tasks/restyle-event-card.md](../tasks/restyle-event-card.md)

## D93 · 2026-11-20 · Not in this restyle: the Find box and the letter rail

**Decision** — The design's Find box (filtering by any part of a name) and its rail of letters to jump to are not built. The page keeps the folding letters it had.
**Rejected** — Building them with the restyle.
**Why** — Both are new behaviour, and the restyle is to change none (09; D82 kept blind scoring out on the same ground). The rail's `#letter-X` links would also go through the router, which treats any link into the app as a navigation and would load the page again rather than scroll. Find stays an open choice in `docs/reference/design/README.md`.

Source: [tasks/restyle-fighters.md](../tasks/restyle-fighters.md)

## D94 · 2026-11-20 · A fighter's row sets the last name first, and the link keeps the full name

**Decision** — A row shows the last name large, then the first name, then the nickname in quotes and italics, then the record (`recordText`), and "Edit" and "Merge…". The link's accessible name is `fighterName` ("Tyson "The Gypsy King" Fury"), not the order it is set in. The rows are a list in two columns. A folded letter shows its last names, in order, after the letter.
**Rejected** — The table with `fighterName` as the link text. Hiding a folded letter's fighters entirely, as before.
**Why** — The list is filed by last name, so the last name leads, as in the design. A screen reader should hear the name as the rest of the app says it. The last names are already loaded, and they say who is under a folded letter.

Source: [tasks/restyle-fighters.md](../tasks/restyle-fighters.md)

## D95 · 2026-11-20 · The letter's button shows "fold" or "open" and its count

**Decision** — Each letter's button holds the letter large and "N fighters · fold" (or "· open" when folded), with the verb hidden from the screen reader, which has `aria-expanded`. Every letter starts open, as before.
**Rejected** — The ▸/▾ marks of the old groups.
**Why** — It is the design's button, and the state is said once to each reader.

Source: [tasks/restyle-fighters.md](../tasks/restyle-fighters.md)

## D96 · 2026-11-20 · With every page restyled, the old list rules go

**Decision** — `.fighters-page` joins the shared `--ds-*` rule, `.muted` and the 80rem `main`; its own rules are `fl-`. The `.group` rules, `.count`, `.page-head` and `td.row-actions` are removed from `front/style.css`: the fighters page was the last to use them. `table.list` and `.record` stay for the delete and merge dialogs and the forms.
**Rejected** — Leaving the unused rules.
**Why** — As for the event card (its "styles no longer used go" decision): the stylesheet holds what the pages render.

Source: [tasks/restyle-fighters.md](../tasks/restyle-fighters.md)

## D97 · 2026-11-20 · A manifest returns, for the installed window; no service worker

**Decision** — `front/manifest.json` names the app "Boxing Clever", opens standalone, and gives the grid mark at 192 and 512 px. Its `start_url` and `scope` are `./`, relative to the manifest, so an installed window opens wherever Atrium mounts the chamber. There is still no service worker, so nothing works offline.
**Rejected** — D10's "`sw.js` and manifest are not carried", for the manifest. A service worker with the manifest.
**Why** — Erez, 2026-11-20, asked for the mark "as the PWA icon", and D10 itself said a manifest could return if an installable window was wanted. D10's reason against a service worker (the app is online by nature and sits behind Atrium's login) still holds.
Supersedes: D10

Source: [tasks/brand-icons.md](../tasks/brand-icons.md)

## D98 · 2026-11-20 · The icons are the mark centred, cut from the original

**Decision** — The grid in `mark.png` sits above centre (its middle at 1906 px of 4096 down). The icons are cut square around the grid's middle. The 32 px favicon is cut tight (a 3000 px square), so the lines still read at that size. The apple-touch icon (180 px) and the manifest's icons (192, 512 px) keep a margin (a 3584 px square). They are PNGs made with macOS `sips`, kept in `front/` beside `style.css`.
**Rejected** — Scaling the original as it is. A `.ico` file. An SVG favicon.
**Why** — Off centre, the mark looks misplaced in a tab or on a home screen. A PNG favicon is read by every browser Erez uses. The original is a raster, so an SVG would be a redrawing.

Source: [tasks/brand-icons.md](../tasks/brand-icons.md)

## D99 · 2026-11-20 · The originals are kept in docs/reference/brand/

**Decision** — `Boxing Clever _ Grid Mark Only.png` becomes `docs/reference/brand/mark.png` and `Boxing Clever _ Scorecard Grid.png` becomes `docs/reference/brand/logo.png`. The logo (the mark over "BOXING CLEVER") is not used by any page yet.
**Rejected** — Leaving them at the root. Putting the logo in the header now.
**Why** — `docs/reference/` is where the design material lives. The header is not part of any restyle so far (D87); the logo waits for the restyle that takes it on.

Source: [tasks/brand-icons.md](../tasks/brand-icons.md)

## D100 · 2026-11-20 · The header shows Erez's logo, 72 px high, in place of the design's mark and word

**Decision** — The header's brand link is `front/logo.png`, Erez's logo (the grid mark over "BOXING CLEVER"), with `alt="Boxing Clever"`. It is shown 72 px high (4.5rem) and stored at twice that, 87 × 144 px, cut tight from `docs/reference/brand/logo.png` and made with `sips`. The header grows to fit it.
**Rejected** — The design's 26 px mark with "BOXING CLEVER" set as text beside it. The logo at the design's 64 px header height or less.
**Why** — Erez asked for the logo. Its words sit under the mark, so it needs about 72 px for them to read; smaller, they blur.

Source: [tasks/header-logo.md](../tasks/header-logo.md)

## D101 · 2026-11-20 · The header takes the design's look and the shared colours

**Decision** — `header.top` joins the shared `--ds-*` rule. Its rule runs the full width of the window, and its content lines up with the pages' content. The section links are muted, and the current one is ink, semibold, and underlined by a 2 px rule at the header's foot. The links, their order and `markNavigation` are unchanged.
**Rejected** — Keeping the header at the old 60rem measure. Its old colours.
**Why** — All four pages are restyled, so the header was the last part of every page in the old look; D87 left it out of the page restyles only because it is on every page.

Source: [tasks/header-logo.md](../tasks/header-logo.md)

## D102 · 2026-11-20 · Every page is 80rem wide

**Decision** — `--measure`, the width of `main`, becomes 80rem for every page, and the per-page `main:has(...)` widening goes. The header's padding reads `--measure`, so the logo sits at the left edge of every page's content. The rest of D81 stands: the `--ds-*` colours are shared, each page's rules are scoped by its class, and there is no webfont (D72).
**Rejected** — D81's "`main` widens to 80rem only when it holds a `.bout-page`", carried by each restyle since. Excepting the fighter card and the not-found page from the header's alignment.
**Why** — The cold read found the logo out of line with the fighter card and the not-found page, which were still at 60rem. The design's content width is 1280 px on every page (`docs/reference/design/README.md`), the fighter card included, and its rules are fluid; D81 kept 60rem only so pages not yet restyled would not change, and all of them are now restyled.
Supersedes: D81

Source: [tasks/header-logo.md](../tasks/header-logo.md)

## D103 · 2026-11-20 · A dropdown of two or three options becomes a row of buttons; more stays a dropdown

**Decision** — `choiceRow` in `front/dialog.ts` draws a choice as a row of buttons in a `role="group"` named for the choice, the chosen one `aria-pressed`. It is used for the three dropdowns with three options or fewer: the corner of fighter A (Red, Blue, Not recorded; red and blue with a swatch), who brought each title in (fighter A's name, fighter B's name, Vacant), and the weight unit (lbs, kg, st). The class, the title to add, the deduction reason (five) and the decision code (twelve) stay dropdowns. Pressing the button already chosen does nothing, as picking a dropdown's own option fires no change. The winner was already radio buttons and stays so.
**Rejected** — The design's button rows for the deduction reason, the decision code and the scheduled rounds (five choices). Keeping every dropdown.
**Why** — Erez, 2026-11-20: "if we have 2-3 buttons that's a good tradeoff. over that it's not". This settles that open choice in `docs/reference/design/README.md`. The scheduled rounds are typed into a box, not picked from a dropdown, so they are not in the rule. The title holder's buttons name the fighters without the nickname (`plainName`) to stay short, and the corner buttons drop "(B is blue)", which the swatch and the label say.

Source: [tasks/restyle-dialogs.md](../tasks/restyle-dialogs.md)

## D104 · 2026-11-20 · The dialog frame has three bands, and the actions keep their order

**Decision** — `DialogForm.view()` wraps the title in `.dialog-head` and the body and error in `.dialog-body` above the existing `.dialog-actions`. The actions keep their order: the form's own buttons, then Cancel. Each dialog's other buttons and its Escape and dirty behaviour are as they were. The reset choice in the delete dialog is marked `danger strong` so it is drawn solid red, and the keep choice red outlined, as in the design.
**Rejected** — The design's Cancel before the main action. The design's close (×) button in the title band.
**Why** — Moving Cancel first would change the Tab order of every form, and the × would add a second Cancel; the restyle is to the look. Escape and Cancel already close every dialog.

Source: [tasks/restyle-dialogs.md](../tasks/restyle-dialogs.md)

## D105 · 2026-11-20 · The dialogs' look is the shared one, laid over their layout rules

**Decision** — `dialog.form` joins the shared `--ds-*` rule, which gains `--ds-danger` (#A50D25, the design's delete colour). The design's look is one block of `dialog.form` rules at the end of `front/style.css`, after the dialogs' layout rules (`.grid`, `.names`, `.judge`, `.titles .line` and the like), which keep their structure. Labels and legends are small muted capitals, and what a label holds is reset to plain text. The old `dialog.deductions` rules, which no dialog had, are removed.
**Rejected** — Rewriting each dialog's layout rules in place. A second set of colours.
**Why** — The layout rules carry decisions of their own (the matches dropping over the row below, D44); laying the look over them changes no layout. One set of colours keeps the dialogs in step with the pages.

Source: [tasks/restyle-dialogs.md](../tasks/restyle-dialogs.md)

## D106 · 2026-11-20 · The header is the design's: the grid mark and the name in type, 64 px high

**Decision** — The header's brand link holds `front/mark.png` (the grid mark, 56 px square for a 26 px box, cut tight around the grid from `docs/reference/brand/mark.png` with `sips`, as the favicon is) with an empty `alt`, then the words "Boxing Clever", set in the display face at 22 px, weight 800, in capitals; the link is named by the words. The header is one row at least 4rem high, wrapping on a narrow window. `front/logo.png` is removed; `docs/reference/brand/logo.png` stays.
**Rejected** — Erez's stacked logo at 72 px (D100). The same logo shrunk to fit 64 px, whose words blur. Keeping `front/logo.png` unused.
**Why** — Erez, 2026-11-20: "the top bar is not as designed, and it's causing the scoring screen to be overflowing the screen". The stacked logo made the header 91 px and the design's row is 64 px. The mark beside the name in type is the design's own header, made with Erez's mark, and it reads at that size.
Supersedes: D100

Source: [tasks/header-to-design.md](../tasks/header-to-design.md)

## D107 · 2026-11-20 · The scorecard's bar goes into the header's row

**Decision** — `front/index.html`'s header has an empty `#page-bar` after the sections. The bout page renders its bar (`bar()` in `front/bout-page.ts`) into it from its `render()` while it is mounted, and clears it in `unmount()`. A header holding a `.bp-bar` hides its own sections, and the crumb starts with "Events /" so that link stays. The rest of D78 stands: the crumb, then "Save progress", "End bout" and the save line, or "Final", "Change decision" and "Reopen scoring", in that order, and the hidden `h1`. The bar's rules are scoped to `.bp-bar` rather than `.bout-page`.
**Rejected** — The bar under the header, as D78 had it. A bar slot on every page through `Component` (the dialogs are components too, and would clear it). Moving the header into each page. The design's "/ Bout 9" at the crumb's end, and its save line before the buttons (new wording, and an order the scorecard's review kept).
**Why** — The design puts the crumb and the buttons in the header's row; two bars took about 90 px from the card while scoring. Rendering into the header from the page keeps the header in `index.html` for every other page and the bar's handlers in the bout page.
Supersedes: D78

Source: [tasks/header-to-design.md](../tasks/header-to-design.md)

## D108 · 2026-11-20 · A label's hint is on the label's line

**Decision** — Where a dialog label carries a hint ("Round (if stopped)", "Time (m:ss)", "Weight (st lb oz)"), its words and the hint are wrapped in one `<span class="label">`, drawn in the dialogs' small capitals with the hint in plain text, so the label is one line over its box.
**Rejected** — Aligning the dialog grid's items to their foot, which moves every other dialog's rows (the fighter search's matches, D44). Removing the hints.
**Why** — A label is a column, its words over its box; the hint was a second item in the column, on its own line, so Time's box sat lower than Round's. In the design the hint is in the label's line.

Source: [tasks/header-to-design.md](../tasks/header-to-design.md)

## D109 · 2026-11-20 · The header is sticky on every page, and scrolling stops below it

**Decision** — `header.top` is `position: sticky` at the top of the window, white, with `z-index: 10` over the page; dialogs are in the browser's top layer and stay over it. `html` has `scroll-padding-top: 5rem`, so the focus moving down the card (D39) or a link to a part of a page stops below the header's 4rem.
**Rejected** — Sticky only on the scorecard. A fixed header with the page padded to clear it. Sticking only the scorecard's bar.
**Why** — Erez asked for it with the scorecard in front of him. Every page has the same header, and one that stays on some pages and scrolls away on others would be a difference to remember for nothing; at 64 px (D106) it costs little. Sticky keeps the header in the page's flow, so nothing has to be padded to clear it. Without the scroll padding, a box the focus goes back up to (Shift+Tab) or a link scrolls to would stop under the header. The padding is for the header's one row; a header wrapped to two rows is a narrow window, which the app does not lay out for (D9), so the padding is not made to measure it.

Source: [tasks/sticky-header.md](../tasks/sticky-header.md)

## D110 · 2026-11-20 · The save line in the header is its first words, the rest a tooltip

**Decision** — The bar shows `shortStatus(status())`, the line up to its first ";" or ":", one line at 0.8rem; the whole of `status()` is the span's `title`. The red of a card that cannot be saved stays. `status()` and what it says are unchanged.
**Rejected** — The whole line in the bar, which wraps the header (Erez: "too much info"). The detail on a line of its own under the header, which is a second bar again. The design's "Saved 21:42 · not final", which needs the time of the last save kept, new behaviour. Dropping the detail.
**Why** — The first words say where the card stands, which is what a glance while scoring needs. What follows says which rounds wait or why a save failed, which is wanted only when something is wrong, and the tooltip keeps it one hover away.

Source: [tasks/short-save-line.md](../tasks/short-save-line.md)

## D111 · 2026-11-20 · A stoppage is offered the round after the last one scored, or the round under way

**Decision** — `stoppedRound` in `front/scorecard.ts` gives the round a stoppage is offered: the round after the last one scored on both sides, unless a later round already holds something (one side typed, or a deduction such as a knockdown logged in it), which is then the round; at least 1, at most the scheduled rounds. The bout page passes it to the decision dialog in place of `lastTyped`'s highest typed round. A TD or T keeps `lastTyped`'s round, the last round on the card: its ending is the cards, and that round is scored (D22). `lastTyped` is unchanged.
**Rejected** — The highest round with anything typed (what it was) for a stoppage. The new round for a TD or T, which would be a round with nothing on the card and refused as missing. The last round scored plus one alone, which would pass a knockdown logged in the stopped round and offer the round after it.
**Why** — Erez, 2026-11-20: "it's usually a TKO/KO in the round". A round is scored when it ends and a stopped round is not scored (D20), so the stoppage is in the round after the last scored. A knockdown is logged as it happens, so it marks the round under way. A corner retirement after round X is entered as round X at 3:00 (D55), and Erez types that over.

Source: [tasks/stoppage-round.md](../tasks/stoppage-round.md)

## D112 · 2026-11-20 · Up and Down step the number boxes, which stay text

**Decision** — `stepped` in `front/entry.ts` steps a whole number by one within a minimum and a maximum, an empty box starting at a given value, and leaves anything else alone. `arrowStep` in `front/dialog.ts` makes a keydown handler from it for a dialog's box: it sets the new value and fires the box's `input` event, so the box's own handler takes it as if typed. The score boxes have their own, `step()` in `front/bout-page.ts`, which steps between 9 and 10 (`steppedPoints`, where a lone 1, a 10 being typed (D35), goes up to 10) and sets the points without moving focus, where a typed 9 or 10 moves it on (D39). The limits are the rules': 1 to 15 scheduled rounds (`MAX_ROUNDS`), deductions of 1 to 10, the round within the scheduled ones, ten points a round. An empty scheduled rounds box starts at 12 and an empty judge's box at the most a card can give, so the arrows go down from the usual. The weights and the time are not stepped. Only the bare arrows step (`stepKey`): with a modifier held or while composing they keep the browser's meaning (selecting, moving the caret).
**Rejected** — `type="number"` with its spinner hidden: the score box's typing rules (a lone 1 waiting for 10, D35) read the text as typed, which a number box does not give while it is invalid, and `maxlength` and selecting the box do not apply to it. Stepping a score box through its input handler, which would move focus away on every press. Stepping the weights, whose stone form ("10 7") is not a number.
**Why** — Erez, 2026-11-20: "I don't care for the arrows, but I like using the arrow up/down to move the number in the input". Keeping the boxes as text keeps every rule about typing in them as it is.

Source: [tasks/arrow-keys.md](../tasks/arrow-keys.md)

## D113 · 2026-11-20 · Before the snapshot, a marquee shows the fighter as they stand

**Decision** — `standingOnTheNight` in `front/format.ts` gives a side's record, weight and colours: the snapshot's once the first save has taken it (`a_won` or `b_won` not null), and before that the fighter's row as loaded with the page, which is what the first save will take (§7). A finalised bout with no snapshot (an import) already counts in the fighter's record, and that save takes its result off first (`recordChange` from `server/rules/records.ts`), so the marquee does too. The TBRB rank stays the snapshot's only (`rankOf`), as the rank is read on the server. Only the scorecard's marquees use it; the event card and fighter card keep the snapshot's record.
**Rejected** — Taking the snapshot when the page opens (a save the user did not make). Leaving the marquee empty until a save, as it was. Changing the event card's rows too, which were not asked about.
**Why** — Erez expected the record on a fresh card, as the design shows it. The fighter's row is what the snapshot will hold, unless the fighter is edited before the first save, in which case the marquee shows the edit, as the snapshot will.

Source: [tasks/marquee-before-save.md](../tasks/marquee-before-save.md)

## D114 · 2026-11-20 · The titles fought for are named under the class

**Decision** — `titlesAtStake` names a bout's titles (`titleText`, joined by " · ", then "title" or "titles"), shown in muted plain text under the class and rounds line, which is now a `.bp-class` block of two lines. A bout with no title has no second line.
**Rejected** — The design's "WBC super bantamweight title", which names the class, not the title's area as the app stores it. Putting the titles in the class line in capitals.
**Why** — The design shows what is at stake under the class; the belts each side brings in stay in the marquees (D78's marquee, unchanged).

Source: [tasks/marquee-before-save.md](../tasks/marquee-before-save.md)

## D115 · 2026-11-20 · VS is level with the names' first line

**Decision** — The corner line is one height, 1.75rem, whether or not it holds the Champion chip, so both names start level. `.bp-vs` is aligned to the top of the marquees and dropped past the corner line (1.75rem and its 0.6rem gap), then centred on one line of a name, whose size is now the custom property `--bp-name-size` on `.bp-marquees` so both rules read it.
**Rejected** — The design's VS centred on the marquees, which a name on two lines pulls down. Measuring the names with a script.
**Why** — Erez: "the VS should be to the top, see what happens with one guy in a single line and the other not".

Source: [tasks/marquee-before-save.md](../tasks/marquee-before-save.md)

## D116 · 2026-11-20 · A draft may end in a round under way, 0–0, holding a deduction logged before it was scored

**Decision** — `isUnderWay` in `server/rules/scoring.ts`: a draft with no result may end in a round recorded 0–0 when at least one deduction is in it. `validateCard` accepts that round, which the 0–0 rule (§1) otherwise refuses, and the schema's foreign key (D18) holds because the round has its rows. The page sends it (`draftToSave`) when a deduction is in the round after the last one scored, the server has not held that round scored, and the card has no result. It loads its boxes empty (`entriesOf`) and is not counted as a stored round (`scoredRounds`, used for the page's count of what the server holds, D35). Scoring the round replaces it; ending the bout in it makes it the §4 stoppage round, 0–0 already. The server's totals count its deduction, as the scorecard's running totals already did; the fighter card's "My card" (`myCardFor`) says nothing for a card whose only row is a round under way, as for any card with no round scored.
**Rejected** — Keeping the knockdown in the browser's storage until its round is scored (Erez chose the server). Dropping D18's foreign key so a deduction could stand without its round. A 0–0 round under way with no deduction, or anywhere but last, or on a card with a result. Sending a stored round cleared under its deduction as under way, which would quietly undo a scored round (D35 refuses it and says why).
**Why** — Erez, 2026-11-20: "I want those to remain if possible", and, of the two ways offered, "Store it in the draft". A knockdown is logged as it happens, before its round is scored, and a draft is the card as it stands; refusing it whole lost the knockdown on leaving the page. The 0–0 row is how the card already writes a round with no points and deductions in it, the stoppage round (§4).

Source: [tasks/kd-in-round-under-way.md](../tasks/kd-in-round-under-way.md)

## D117 · 2026-11-20 · An event's place is a venue record, with a city, region and country

**Decision** — A `venue` table holds each place once: its name, city, region (a state or province, which may be empty) and country. An event points to one venue. The event form picks it by search or adds a new one. It is built after Erez's check of 09 and before 10, so both imports write venues.
**Rejected** — The place as one string, shown as typed (D84). Venue, city, region and country as fields on each event, which would spell one arena two ways on two nights. Venue, city and country with no region, which would drop the sheet's state ("Anaheim. CA").
**Why** — Erez, 2026-11-20: "we can even save it separately and use it so later I may want to see all venues in Las Vegas or in the UK I saw", and, asked, "Venues as records" with "Venue, city, region, country". A venue typed once groups every night there under one name; the country, always present, is what "everything I saw in the UK" filters on. D84 kept the location as typed only because the sheet's cells could not be split reliably for display; a split stored once, and checked by the migration and the import, settles that.
Supersedes: D84

Source: [tasks/venues.md](../tasks/venues.md)

## D118 · 2026-11-22 · The migration keeps an unsplit location's parts and leaves the rest empty, rather than listing it

**Decision** — Migration 007 splits each location at its commas: three parts are venue, city, country; four add the region; five or more keep the extra in the venue's name. Empty parts (",,", a leading comma) are dropped before counting. One with two parts keeps the venue and city and leaves the country `''`; one with one part keeps the name and leaves the city and country `''`; one with no part at all (empty, spaces, only commas) is an "Unknown venue" with the rest `''`. So every event keeps its id and gets a venue, and the migration always commits. The venue form fills them in, and the pages show such a venue's name large, saying nothing twice. The schema allows `''` in a city and a country; the API does not, and a PATCH that leaves one `''` is refused, so a venue the migration could not split is fixed whole.
**Rejected** — A migration that refuses an unsplit location and lists it (the acceptance as first written): migrations are plain SQL run when the chamber opens its database, where no one reads a list, and a refusal would stop the chamber. A script to run before the migration.
**Why** — Erez's dev database splits cleanly ("O2 Arena, London, UK", "3 Arena, Dublin, Ireland"); the rule is for what it may not, and an empty part is visible on the page and fixed once in the venue form.

Source: [tasks/venues.md](../tasks/venues.md)

## D119 · 2026-11-22 · An event answers with its venue; venues are added and fixed, never deleted

**Decision** — `GET` of an event, of the list and of a write's answer gives the event's `venue_id` and `venue`, the venue's four parts (`eventView` in `server/api/events.ts`), so the pages need no second call. `/api/venues` lists, adds and edits venues; there is no delete, as events point to a venue, and no merge of two venues yet. A venue that does not exist is a 400 from the schema's foreign key (D30), the same four parts twice a 409 from its index.
**Rejected** — The pages fetching each venue. The venue's parts flattened into the event. A venue delete or merge, which nothing asks for yet.
**Why** — The pages show the place everywhere an event appears; one answer keeps them as simple as they were with the location string.

Source: [tasks/venues.md](../tasks/venues.md)

## D120 · 2026-11-22 · The place reads as the design sets it: the city large, the venue, region and country under it

**Decision** — `placeLines` gives the city, set large on the events list and the event card, and under it the venue then the region and country, "T-Mobile Arena · NV, USA", in the muted small style (`Events.dc.html`, `Event.dc.html`). The scorecard's crumb names the city, with the whole place (`venueText`) as its tooltip, as the design's crumb does. The event form shows a chosen venue's name strong and the rest beside it, with "change" and "edit venue".
**Rejected** — The location as one line (D84, superseded by D117). The venue large and the city under it.
**Why** — The design sets the city first and large; with the place stored in parts it can, which D84 said it could not.

Source: [tasks/venues.md](../tasks/venues.md)

## D121 · 2026-11-22 · The event and venue forms ask before discarding what was typed

**Decision** — The event form is dirty when its date or venue differs from the event's, or, for a new event, when a venue is chosen or a search typed; the venue form when any box differs. Cancel and Escape then ask first, as the fighter and bout forms do (D44).
**Rejected** — Leaving the event form without a dirty check, as it was.
**Why** — The event form now holds a search and a chosen venue, and the venue form four boxes; at ringside these take a moment to type, which is D44's reason.

Source: [tasks/venues.md](../tasks/venues.md)

## D122 · 2026-11-22 · A bout does not answer its venue; its page reads the event, which does

**Decision** — `GET /api/bouts/:id` is unchanged and carries `event_id` only. The scorecard already reads the bout's event (`/api/events/:id`), which answers the venue (D119). The acceptance's "`GET` of an event or bout answers the venue's parts" is met for the event; for the bout, through its event.
**Rejected** — Adding the venue to every bout's answer (`boutView`), which the event card's list of bouts and the fighter card's history would carry for nothing.
**Why** — The one page that shows a bout's place already makes that call; nothing else that reads a bout shows where it was.

Source: [tasks/venues.md](../tasks/venues.md)

## D123 · 2026-11-22 · The venue's name is set large, with its city, region and country under it

**Decision** — `placeLines` gives the venue's name, set large on the event card and the events list, and under it the city, region and country in one muted line ("Las Vegas, NV, USA"). `venueAndCity` gives the crumb's "O2 Arena, London"; `venueText`, the whole place, stays its tooltip. Empty parts are left out, and a line with nothing in it is not drawn. The rest of D120 stands: the event form shows a chosen venue's name strong and the rest beside it, with "change" and "edit venue".
**Rejected** — The city large and the venue under it, as the design sets it (D120). The venue alone in the crumb.
**Why** — Erez, 2026-11-22: "I would use the Arena name and the city, rather than the city." A night is remembered by the arena; London alone says little when the O2 and Wembley are both there.
Supersedes: D120

Source: [tasks/venue-name-first.md](../tasks/venue-name-first.md)

## D124 · 2026-11-22 · The real import runs into a fresh database; the test database is set aside, not deleted

**Decision** — Erez's dev database (`data/boxing.db`), which holds the events, bouts, fighters, titles and venues he made while testing tasks 07–09 and the venues, stays as it is until the importer is ready. The real run of the v1 import starts by stopping the chamber and renaming that file to `data/boxing-test-<date>.db`; the chamber then creates a fresh database (migrations, the weight classes) and the import runs into it. The test file is kept to look back at. The importer's tests run on their own fixtures, never on that file.
**Rejected** — Clearing the test data now, while Erez is still testing on it. Importing into the test database: its bouts would collide with v1's on the import's key (event date and fighter names) and be skipped as already there, its finalised bouts have already moved records that v1's fights would count again, and its titles and fighters would sit beside v1's for a merge by hand. Deleting the test file.
**Why** — Erez, 2026-11-22: the two events he scored for testing were also scored in the old app, "so nothing will be lost", and "Keep it for now, store the decision."

Source: [tasks/10-import-v1.md](../tasks/10-import-v1.md)

## D125 · 2026-11-22 · v1's cards are read as v1 wrote them, not as IMPORT.md described them

**Decision** — Measured on 2026-11-22 against v1's code and its 172 Mongo documents (29 events, 27 Jun 2025 to 4 Apr 2026), the mapping is:
- **Deductions.** v1 stored each deduction as its reason alone (`KnockDown`, `LowBlow`, `Holding`, `HeadButt`, `IllegalPunch`, `Other`) and no points. A deduction is one point where the side's `round_score` less its `total_score` equals the number of its deductions in that round; where it does not, the bout is rejected. `IllegalPunch` becomes `other` with the note `illegal punch`.
- **Stoppage round.** v1 dropped it, so a stopped card holds rounds 1 to N−1 for a result in round N. The importer adds round N at 0–0 (SPEC Scoring §4). A stopped card with rounds missing before N is rejected. A card with no rounds at all is imported as watched, not scored.
- **Winner.** v1 wrote `draw` only for `MT` and `T` and a side for everything else. The winner's kind comes from the decision type (§5); the side from v1 where the type has one.
- **Final or draft.** A document with a decision type is final, whatever its `is_draft` says, because v1 moved both records the first time a result was saved. A document with none is a draft.
- **Records.** v1's fighter rows already count every result, so each fighter arrives with v1's record as it stands and the finalised bouts are written without moving it again.
- **Empty values.** Judges' totals of 0–0 are no card. A result round of 0 is none. An empty time is none.
- **Every card passes the rules** that `PUT /api/bouts/:id/card` applies before it is written; one that fails is rejected with the rules' problems as the reason.
**Rejected** — Parsing `"<points> <reason>"`, which is what IMPORT.md said v1 stored and is not. Taking one point per deduction without checking it against the round's total. Importing a stopped card as v1 left it, which the rules would refuse the next time it is saved. Trusting `is_draft`, which would leave 26 fights out of the bouts but in the records.
**Why** — IMPORT.md's paragraph on v1 was written from the schema file. The front end that filled it shows what was really stored, and the data agrees: 71 deduction strings, all bare reasons, and the total matches the count in every round but two, both in bout 142.

Source: [tasks/10-import-v1.md](../tasks/10-import-v1.md)

## D126 · 2026-11-22 · v1's `T` is a draw over the distance and becomes `D`; a `TD` stays rejected

**Decision** — v1's decision list labels `T` "Draw", and its 7 `T` bouts are cards that went the distance. Here `T` is a technical draw and `D` a draw, so v1's `T` is imported as `D`. A `TD` from either source, and a `T` from the sheet, are still rejected to the list for Erez to enter by hand with the last round scored.
**Rejected** — Mapping v1's codes as they are, which D53 then rejects as technical draws.
**Why** — The same letter means two things in the two apps. D53 was decided on IMPORT.md's word that "v1 already stored codes", before anyone read v1's list.
Supersedes: D53

Source: [tasks/10-import-v1.md](../tasks/10-import-v1.md)

## D127 · 2026-11-22 · Who brought a title in may be not recorded

**Decision** — `bout_title.holder_side` may be null, meaning not recorded, as `corner_a` is for an imported bout. v1 never stored who held a belt coming in, so its title bouts arrive with the holder null, except under a title v1 called Vacant, which arrives `vacant` (D42). Erez fills the holders in by hand in the bout form afterwards. A migration lifts the NOT NULL, and the rules, the API and the pages that read the holder are changed with it, in this task, before the importer writes a title bout.
**Rejected** — Rejecting every title bout from v1 (about 82 title rows). Guessing the holder from fighter A, or from an earlier bout's winner.
**Why** — Erez, 2026-11-22: "not recorded".

Source: [tasks/10-import-v1.md](../tasks/10-import-v1.md)

## D128 · 2026-11-22 · A v1 bout with no snapshot is imported with none

**Decision** — 36 of v1's documents (bouts 1–38, saved November and December 2025) were written before v1 kept the fighters' record, weight and colours in the document. They are imported with the as-of snapshot empty. Their scheduled rounds, class and event come from MySQL.
**Rejected** — SPEC §7's rule for a finalised bout with no snapshot, the fighter's record today less this bout's result: for a fight a year old that is the wrong record, stated as the record on the night.
**Why** — Erez agreed, 2026-11-22. Nothing is guessed (IMPORT.md). Still to settle while building: `card.ts` applies that §7 rule the next time such a card is saved in the app, which would fill the snapshot with the wrong record; the importer must not leave that open.

Source: [tasks/10-import-v1.md](../tasks/10-import-v1.md)

## D129 · 2026-11-22 · A location ending in a US state is in the USA

**Decision** — When the last part of a location is a two-letter US state code (`Honda Center, Anaheim, CA`), that part is the venue's region and its country is `USA`. This holds for both imports. Any other location is split as IMPORT.md says, and one that does not give a venue, a city and a country is rejected.
**Rejected** — Rejecting them for Erez to retype (12 of v1's 28 locations, and most of the sheet's 218). Leaving it for task 11, as IMPORT.md did: v1 has them too.
**Why** — Erez, 2026-11-22: "I followed the American convention of not stating the country, you can assume all those are indeed the US". The spelling `USA` is Claude's.

Source: [tasks/10-import-v1.md](../tasks/10-import-v1.md)

## D130 · 2026-11-22 · The import is a script; there is no import endpoint

**Decision** — `scripts/import-v1.ts` (and task 11's script) call `server/import/` directly. `POST /api/imports/:source` is taken out of SPEC's API table and is not built.
**Rejected** — The endpoint SPEC listed, alone or beside the script.
**Why** — The dumps are files on the machine, run a handful of times by the developer, with a report to read in the terminal. An endpoint would need an upload and a page for a one-time job. Erez agreed, 2026-11-22.

Source: [tasks/10-import-v1.md](../tasks/10-import-v1.md)

## D131 · 2026-11-22 · v1's MySQL tables are dumped as tab-separated files

**Decision** — Each MySQL table is dumped with `mysql --batch` to `data/import/v1/<table>.tsv`, a header line and one row per line. Mongo stays `mongoexport --jsonArray`.
**Rejected** — `mysqldump --complete-insert`, as IMPORT.md had it, which needs a parser for SQL INSERT statements. A MySQL driver to read the live database, which is a dependency for a one-time step (D8's reason).
**Why** — A tab-separated file is read with a split. Claude's choice; Erez takes the dumps.

Source: [tasks/10-import-v1.md](../tasks/10-import-v1.md)

## D132 · 2026-11-22 · A fighter's record is v1's row plus the results v1 never counted (supersedes D125 in part)

**Decision** — v1 began moving records on a result on 2026-05-30 (its commit 1630ec2). Before that a result changed nothing in the fighter table, so the row still holds the record Erez typed before the fight. A fighter therefore arrives with v1's row plus the result of each of their bouts whose document was last saved before 2026-05-30, counted by SPEC Scoring §6. A result saved on or after that day is already in the row and is not counted again. This replaces the *Records* line of D125, which said v1's rows count every result; the rest of D125 stands, and so does "a document with a decision type is final", whose reason is now that the result is a result, not that v1 counted it.
**Rejected** — Copying v1's rows as they are, which leaves 119 results out of the records: Brian Norman Jr. would arrive 28–0 after the loss to Haney that is in his bouts. Rebuilding every record from the latest snapshot plus results since (D13's recompute rule), which gives the same answer where there is a snapshot and has none to start from for the 36 bouts without one.
**Why** — Measured on the dumps, 2026-11-22: 119 documents were last saved before 2026-05-30 and 53 were created on or after it, with none between. Of the fighters with one bout, all 146 sides in the first group have a row equal to the document's pre-fight record, and all 96 in the second a row equal to that record plus the result. No exception either way. Claude's finding and rule; Erez accepted it, 2026-11-22.

Source: [tasks/10-import-v1.md](../tasks/10-import-v1.md)

## D133 · 2026-11-22 · Two v1 fighters with the same name are one fighter

**Decision** — Names are compared trimmed and without regard to case. v1 rows with the same first and last name become one fighter, and every bout of theirs points to it. The row kept is the one whose latest bout is the latest, by event date and card order: its nickname, weight, colours and record are the fighter's, with the results v1 never counted added from that row's own bouts only. The other row's typed record is dropped, as a merge drops the duplicate's (D28). The report names each fold. Today that is one pair: Brian Norman Jr., ids 71 (27–0, one bout) and 215 (28–0, one later bout), who arrives 28–1.
**Rejected** — Erez merging them in v1 before the dump. Rejecting both rows' bouts. Importing two fighters with one name, which the exact-name match of a re-run or of the sheet's import could not tell apart.
**Why** — Erez, 2026-11-22: "Importer handles it". The later row was typed when the earlier fight was already history, so it already counts it; adding the earlier row's results again would count that fight twice.

Source: [tasks/10-import-v1.md](../tasks/10-import-v1.md)

## D134 · 2026-11-22 · The holder change has a task file of its own

**Decision** — D127's migration and the changes that go with it are recorded here, not in `tasks/10-import-v1.md` as D127 said.
**Rejected** — A `## What was done` section in task 10 for this commit.
**Why** — A task file with a record is compiled as done (tasks/README.md), and task 10 has no importer yet. `tasks/retirement-is-a-tko.md` did the same for a change the import needed first.

Source: [tasks/holder-not-recorded.md](../tasks/holder-not-recorded.md)

## D135 · 2026-11-22 · After a draw with the holder not recorded, nobody is shown holding the title

**Decision** — `holderAfter` gives null for a draw or a no contest whose line has no holder, so the title is in nobody's list of titles held until a later finalised bout with it on the line says otherwise, or Erez fills the holder in.
**Rejected** — Leaving it with whoever the earlier watched bouts left it with, when that fighter is one of the two. Counting the line as vacant in the pages' wording.
**Why** — SPEC §8 lets the last finalised bout decide, and this one does not say whose belt it was. The earlier holder may have lost it off-screen and be the challenger here, so carrying it over would state something the app was not told. The pages say "holder not recorded", not "vacant", because the belt was not vacant.

Source: [tasks/holder-not-recorded.md](../tasks/holder-not-recorded.md)

## D136 · 2026-11-22 · The bout form offers "Not recorded" for any title line, and the holder becomes a dropdown

**Decision** — Who brought a title in has a fourth option in the bout form, "Not recorded", on every bout, and the API accepts null from any caller. With four options it is a dropdown, no longer a row of buttons. A title newly put on the line still starts as vacant, as before.
**Rejected** — Showing the option only on a line that already has no holder. Refusing null over HTTP, so only the importer could write it. Keeping the row of buttons with four on it, against Erez's rule of 2026-11-20 (buttons for two or three, a dropdown for more).
**Why** — `PATCH /api/bouts/:id` replaces the whole title list, so a form that could not send null back would force Erez to pick a holder for every belt on an imported bout before he could change anything else about it.

Source: [tasks/holder-not-recorded.md](../tasks/holder-not-recorded.md)

## D137 · 2026-11-22 · A fighter arrives with the record going into their latest v1 bout, and that bout's result is added once

**Decision** — v1's row for a fighter is the record typed for their latest bout: the record going into it where the document was last saved before 2026-05-30, and that record with the result counted where it was saved after. A fighter is created with the record going into their latest v1 bout, which is the row, less that bout's result where v1 had counted it. The result is added when the importer writes that bout as final, in this batch or a later one. No earlier bout adds anything. Where the latest bout is rejected or unscored the record stays as it went in, so a bout Erez then enters by hand is counted once.
**Rejected** — D132's rule, the row plus the result of every bout saved before 2026-05-30. It is right for a fighter with one bout and wrong for the 17 with more: Naoya Inoue's row, 31–0, is the record typed for his third bout here, so adding all three results gives 34–0 where he is 32–0. Rebuilding from the latest snapshot, which the oldest documents do not have.
**Why** — Found on the dumps while building, 2026-11-22: for each of the 17 fighters with more than one bout, the row equals the latest bout's snapshot where that document was saved before the day, and the snapshot plus the result where after. On a scratch database the import leaves Inoue 32–0, Saul Alvarez 63–3–2, Norman 28–1, and a second run changes nothing. Claude's finding; Erez accepted D132 on the one-bout evidence and has not seen this one.
Supersedes: D132

Source: [tasks/10-import-v1.md](../tasks/10-import-v1.md)

## D138 · 2026-11-22 · A v1 bout with a card and no snapshot is marked, and no later save takes one (supersedes D32 in part)

**Decision** — Migration 009 adds `bout.no_snapshot` (0/1, 0 for every bout made in the app). The import sets it on a bout that arrives with a card and no record on the night. `PUT /api/bouts/:id/card` takes the as-of snapshot of a side that has none unless the bout is marked, whether it is saved as a draft or as final. SPEC Scoring §7 says so.
**Rejected** — §7's rule until now (D32): snapshot a finalised bout that has none with today's record less its own result. Telling these bouts apart without a column, as "final with no snapshot", which was built first: the reader of the diff showed that one such bout reopened as a draft is then an ordinary draft with no snapshot, and its next save takes today's record.
**Why** — This is the point D128 left open. The 34 bouts concerned are a year old, and today's record less one result is not the record on that night; the first correction of such a card in the app would have written it as if it were. The unscored bout with no document is not marked: nothing was ever saved for it, so its first save here is its first save, as for a bout made in the app.

Source: [tasks/10-import-v1.md](../tasks/10-import-v1.md)

## D139 · 2026-11-22 · A fighter whose v1 record cannot hold the result v1 counted has their bouts rejected

**Decision** — Where taking the latest bout's counted result off v1's row would leave a number below zero, the importer does not make the fighter, and each bout of theirs goes on the rejects list with that reason.
**Rejected** — Stopping at zero. Using the row as it is and adding nothing.
**Why** — It means the row was changed by hand after v1 counted the result, and then nothing says what the record going into the bout was. None of v1's fighters is in this state today (96 of 96 checked on the dumps); the refusal is there so that a later dump cannot bring one in quietly.

Source: [tasks/10-import-v1.md](../tasks/10-import-v1.md)

## D140 · 2026-11-23 · The sheet's two files are written by a script from a copy of the Numbers file

**Decision** — `scripts/sheet-export.jxa.js`, JavaScript for Automation run with `osascript`, opens a copy of `docs/reference/boxing.numbers` in Numbers and writes `data/import/sheet.csv` and `data/import/sheet-colours.csv`. `sheet.csv` is Numbers' own CSV export of the table, so the CSV stays the source of every value; the colours are read as D64 says. The export is no longer done by hand, and can be run again whenever the sheet is corrected.
**Rejected** — Erez exporting by hand (D8's wording), which leaves the colours to a second step and makes each correction of the sheet two steps. Writing the CSV from the cells' displayed values, which was tried first: Numbers repeats a merged cell's value on every row it covers, so the category and date came out on the fighters' rows too.
**Why** — Erez, 2026-11-23, asked whether Claude may export both files itself, opening Numbers on a copy: "Yes, export them". The script's output is byte for byte the files that were measured. It adds no dependency; D8's reasons against a parser library stand.
Supersedes: D8

Source: [tasks/11-import-sheet.md](../tasks/11-import-sheet.md)

## D141 · 2026-11-23 · The winner is the row with the Decision cell, and the judges' cards check it

**Decision** — The row that carries the `Decision` cell is the winner's. Where the sheet has all three judges' totals for the bout, they must give the same winner, or the bout is rejected. A points decision typed on both rows is settled by the judges' cards, and rejected when there are none; a stoppage typed on both rows is the row's that carries the stoppage's cell. A draw or a no-contest may be on either row or both. The sheet's own totals are not asked.
**Rejected** — Inferring the winner from the totals (IMPORT.md until now). Requiring the totals to agree with the Decision row, which Erez accepted on 2026-11-23 as Claude proposed it, before it was measured: in 466 points decisions with the cell on one row, the winner's total is lower in 41 and level in 39, because the rounds are Erez's own card and not the judges'. That check would have refused 80 bouts for being scored against the official result.
**Why** — Measured on the export: the cell is on one row in 1,039 of 1,105 bouts; where three judges are given they give that row the win in 419 of 420 (among them 326 UD at 3–0, 51 MD at 2–0 with one level, 40 SD at 2–1). Erez accepted the row as the winner; replacing the totals check with the judges is Claude's, and is his to overrule.

Source: [tasks/11-import-sheet.md](../tasks/11-import-sheet.md)

## D142 · 2026-11-23 · A stoppage is read from the cell that holds its time or marker, on the winner's row

**Decision** — After a stoppage the winner's row has the time (`2:44`), or `KO`/`TKO` where none was noted, in the cell of the round it ended in, and the other row has `x`. That round is stored 0–0 with the time, or with no time. `RSC` is a `TKO`. A retirement (`RTD`, `RET`) has no such cell: it is a `TKO` at 3:00 of the last round scored (D55). Rejected to the list: a `KO`, `TKO` or `DQ` with no such cell (18 bouts), a time on the row that does not carry the decision (5), a retirement with a time in a round (2), and cells that are not rounds, then the stoppage, then `x` (7).
**Rejected** — IMPORT.md's reading until now, the marker on the stopper's row and the time on the stopped fighter's: no bout in the sheet has both. Reading a `TKO` with no time cell as stopped in the first `x` round, or as a retirement: the sheet does not say which, and the card's shape differs between them.
**Why** — As measured: of 523 stopped bouts, one row has the time or marker and the other `x` in every one, and that row carries the Decision cell in 507.

Source: [tasks/11-import-sheet.md](../tasks/11-import-sheet.md)

## D143 · 2026-11-23 · Digits and missing decisions, as Erez ruled

**Decision** — `3` on one row and `0` on the other is a unanimous decision for the 3. Any other digits in the `Decision` column, a bout with no decision, and a spelling outside the table in `server/import/sheet-card.ts` (`KBO`, `ND`, ``Z`che``) are rejected to the list. `D` and `DRAW` are a draw (`D`); the sheet does not tell a majority draw apart.
**Rejected** — Reading `2`/`1` as a split decision (it could be a majority one). A `DEC` for a bout with no decision, the winner by the totals.
**Why** — Erez, 2026-11-23: "Yes, all five" to the readings proposed, this one among them. 19 bouts have no decision and 5 have other digits.

Source: [tasks/11-import-sheet.md](../tasks/11-import-sheet.md)

## D144 · 2026-11-23 · A name is read without its marks, and the marks say who held which belt

**Decision** — `(c)`, a bracket and `#N` are taken out of a `Boxer Name` before it is matched. `#N` and a bracketed number are a ranking and are not kept. A bracket of letters (`(WBC/WBA/WBO)`) names the bodies whose belts the fighter came in holding. Who held each belt of a title line: nobody when the line marks that belt vacant; the fighter whose bracket names its body; else the one fighter marked `(c)`; else not recorded (D127).
**Rejected** — Every title line with no `(c)` as vacant. Holder not recorded on every belt of a unification, which was proposed before the brackets were seen.
**Why** — Erez, 2026-11-23: "Yes, all five". 251 rows carry a bracket or a ranking. Of 499 title bouts, 279 have one `(c)`, 129 none and a vacant belt, 91 neither, and none has `(c)` on both. Not kept: the ranking is TBRB's or a body's, the sheet does not say which, and task 13 back-fills TBRB's.

Source: [tasks/11-import-sheet.md](../tasks/11-import-sheet.md)

## D145 · 2026-11-23 · A belt is filed under the body and area a table gives its spelling

**Decision** — A title line is the class and the belts written before it, split at `/`, `&`, `,` and `. `. `server/import/sheet-belts.ts` maps each spelling the sheet uses (98 after case, hyphens, "vacant", "interim" and the women's `W` are taken out) to a sanctioning body and an area; a spelling not in it rejects the bout. A body alone takes the area of the next belt on the line that is written as a world body and its area (`WBC World`, `WBC International`, not `NABF`), or "World" when the line says world after the class, and is rejected otherwise. "Interim" and "Vacant" are read per belt. An eliminator and a tournament bout are the class alone, with no title. A class is matched by its name, its "Junior" name, or one of four older names (Strawweight, Light Welterweight, Light Middleweight, Junior Heavyweight).
**Rejected** — Splitting a spelling into body and area by rule (first word the body), which files `Commonwealth` and `British` under no body and `NABO` apart from `WBO NABO`. The table in this task file, as first offered to Erez: it has to be in the code to be used, and two copies would drift.
**Why** — Erez, 2026-11-23: "Yes, all five". The table's right-hand side is Claude's reading (CBC for Commonwealth, BBBOFC for British and English and the area titles, EBU for European, ANBF for Australian, WBC for NABF, WBO for NABO, IBF for USBA; `WBA Super World` as the WBA World title and `WBA Normal World` as "World Regular"; areas spelled as the titles v1 brought in spell them) and is Erez's to correct in that file. 5 title lines are rejected as written.

Source: [tasks/11-import-sheet.md](../tasks/11-import-sheet.md)

## D146 · 2026-11-23 · Fighters from the sheet: matched on the whole name, and the record of their latest night

**Decision** — A sheet name is matched against the whole name of the fighters here, ignoring case, and exactly against their aliases (D14). A name that matches nobody makes a fighter: the first word is the first name and the rest the last. Every spelling the sheet uses becomes an alias of its fighter. A new fighter's record, weight and colours are those the sheet wrote for their latest night, and that night's result is added when its bout is written, as D137 does for v1. A night whose record or weight cannot be read is passed over for this, so one bad cell rejects its own bout and not the fighter's others. A fighter who was here already keeps their record: the result is added only while the fighter's record is still exactly the one the sheet wrote going into that bout. A record with no bracket (`1-0-0`) has no knockouts.
**Rejected** — Matching on first and last name as v1's import does, which misses a fighter the app splits differently. Adding every sheet result to the record, which D132 did and D137 corrected. Marking which fighters the sheet created, to know whose record is the sheet's on a later run: a column for one import. Refusing the 109 records with no bracket: 93 of them are `0-…`.
**Why** — Proposed to Erez on 2026-11-23 beside the five readings and not ruled on separately; his to overrule. A fighter v1 brought in has a later record than any in the sheet. Known limits: a fighter all of whose v1 bouts were rejected is made by the sheet with the sheet's record, and a later v1 run adds only its latest result to it; a fighter here already whose record happens to equal the sheet's going into their latest sheet bout (a 0-0-0 made in the app) has that result added; and a bout fixed after a later night was imported adds nothing, since the record has moved on.

Source: [tasks/11-import-sheet.md](../tasks/11-import-sheet.md)

## D147 · 2026-11-23 · A bout v1 brought in gets its record on the night from the sheet

**Decision** — A sheet bout found here already (same day, same two fighters) is left as it is: v1 holds the card. Where a side of that bout has no record on the night and the sheet's cells for that fighter can be read, they are written as that side's snapshot; a side that has one keeps it; the `no_snapshot` mark is taken off once both sides have one. Otherwise D138 stands: a marked bout takes no snapshot from a save of its card.
**Rejected** — Leaving v1's 34 marked bouts without a record for good (D138 as written). Replacing v1's card with the sheet's.
**Why** — D138 marked those bouts because the record on a night long past cannot be worked back from today's; the sheet wrote it down that night. BOXING-CLEVER-V1.md already said the sheet wins for the snapshot and v1 for the card. Only the card of 19 April 2025 is in both (4 bouts, 3 of them without a snapshot).
Supersedes: D138

Source: [tasks/11-import-sheet.md](../tasks/11-import-sheet.md)

## D148 · 2026-11-23 · A place is split as it is written, and the ones that come out wrong are corrected in the app

**Decision** — The sheet's locations are split at `.` and `,` as migration 007 and v1's import split theirs (D117, D129), and a bout's place within its card is its place under its date cell. A location with fewer than three parts is rejected. One with three or more is imported as split, including those whose parts are not venue, city and country: on this export the countries `Nevada`, `Las Vegas`, `CN`, `C` and `Québec`, a venue whose name holds a full stop (`James L. Knight Center`), and the UK written `UK`, `England`, `Wales`, `Northern Ireland` and `North Ireland`. Erez corrects those in the sheet or in the venue form.
**Rejected** — A table of countries, rejecting a last part that is not in it: it would settle `UK` against `England` for Erez, and reject every country not thought of. Splitting at commas only where there is one, which was tried on the three locations that mix the two and gets a different one of them wrong.
**Why** — IMPORT.md's rule is that a location which does not give a venue, a city and a country is refused, never guessed; which words are a country is not something the split can know. The wrong ones are few and are listed in IMPORT.md.

Source: [tasks/11-import-sheet.md](../tasks/11-import-sheet.md)

## D149 · 2026-11-23 · The sheet's 240 undated bouts are left out

**Decision** — The first 240 bouts of the sheet (lines 2–720 of the export), which stand under no `Date/Location` cell, are not imported. They stay on the rejects list of every run, and no date is added to the sheet for them.
**Rejected** — Erez adding dates to the Numbers file and exporting again (offered, not chosen). Importing them under an event with no date, or a date worked out from the fighters' records: a bout belongs to an event on a day, and nothing is guessed.
**Why** — Erez, 2026-11-23, asked whether those bouts have dates he can add or should stay out: "Leave them out".

Source: [tasks/11-import-sheet.md](../tasks/11-import-sheet.md)

## D150 · 2026-11-23 · The figures are level at the foot of the marquees; what is between them and the name is not

**Decision** — Each side's record, TBRB rank, weight and colours are pushed to the foot of its marquee (`margin-top: auto` on `.bp-stats`; the two marquees already stretch to one height). The nickname, the belts and a missed-weight note stay directly under their own name, so with one name on two lines they are not level with the other side's.
**Rejected** — Laying both marquees on one grid with a row for each kind of line, which would level the nicknames and belts too: it moves a one-line name's nickname away from the name, and Erez asked for the figures. Keeping the name on one line by shrinking it: the name's size is the design's.
**Why** — It is the smallest change that does what was asked, and it leaves the marquee as designed in every case where both names take the same number of lines. When one side's figures wrap to two lines and the other's do not, their last lines are level, not their first.

Source: [tasks/marquee-stats-level.md](../tasks/marquee-stats-level.md)

## D151 · 2026-11-23 · Search and more information comes after step 15

**Decision** — This task is not built during phase 1. It is taken up after step 15's sign-off. Until then this file only collects, under "Wanted", what Erez finds himself looking for. Nothing in steps 12–15 waits on it.
**Rejected** — Placing it before a numbered step, as the fighter card and the venues were placed. Leaving the wants unwritten until then.
**Why** — Erez, 2026-11-23: "but that task happens after 15!" Steps are done strictly in order (PLAN.md), and the wants are best written down while he is browsing the imported fights, which is now.

Source: [tasks/search-and-more-information.md](../tasks/search-and-more-information.md)

## D152 · 2026-11-26 · A chosen fighter stays in the search box, and typing in it searches again

**Decision** — Each side of the bout dialog is one box at all times. With a fighter chosen it holds their name, in the bold type the chosen line had, with their record under it. Going into the box selects the whole name. Any typing that leaves the box holding something other than that name un-chooses the fighter and searches for what the box now holds (`sideTyped` in `front/entry.ts`); nothing is written until Save, and a name typed back in full is the fighter again on Save, as before (D38). The "change" button goes. A finalised bout's box is read-only (D30).
**Rejected** — Keeping the chosen line and making "change" plainer, or having it empty the search box: still a click before typing, and Erez read the line as frozen. An "edit" beside the name that opens the fighter's own form from the bout dialog: that edits the fighter everywhere, which is the fighter page's job, and what Erez described is typing a different name. Choosing as you type, so the box always holds a fighter: rejected in D38 and still is.
**Why** — "More flexibility on the fighter name": the name is where he looks and where he types, so the name is the control. Selecting it on the way in is what makes one key enough.

Source: [tasks/fighter-name-and-winner-up-front.md](../tasks/fighter-name-and-winner-up-front.md)

## D153 · 2026-11-26 · The winner is the first thing in the decision dialog, as large buttons; a choice of two or three is buttons, more a dropdown

**Decision** — The decision dialog opens with the winner: one square button per answer the decision allows (`button.win`, the dialog's own markup, not `choiceRow`), the fighter's name in the display type of the scorecard, the chosen one filled in ink with `aria-pressed`. A decision with one answer shows it as one pressed button reading "Draw" or "No winner". The decision dropdown, the round and time and the judges' cards follow in their old order. Finalise with no winner picked outlines the buttons in red and says "pick the winner"; the mark and the message go together, once there is a winner. Pressing a winner, the pressed one too, makes the result the user's, so the cards no longer fill it (D41). By keyboard: the dialog opens with the cursor on the first winner button; Tab moves between the buttons, a lone "Draw" or "No winner" among them; Enter or Space presses one and does not finalise; the arrow keys do nothing on them; Enter in the round, the time or a judge's box finalises as before. The rest of D103 is restated here unchanged: `choiceRow` in `front/dialog.ts` draws the corner of fighter A, who brought each title in and the weight unit as rows of buttons, the chosen one `aria-pressed`, a press on it doing nothing; the class, the title to add, the deduction reason and the decision code stay dropdowns.
**Rejected** — Leaving the winner under the decision and only restyling the radios: he missed it there twice. Drawing it with `choiceRow`: that row is small by design, and a press on its chosen button does nothing, where here it confirms what the cards filled in. Arrow keys moving between the two as they did between the radios: two buttons are one Tab apart, and it is more code than the dialog needs. Colouring the buttons by corner: the dialog is not told the corners, and a corner may be unrecorded. Refusing the dialog's other fields until a winner is picked: the judges' cards can pick the winner (D41), so they must stay open.
**Why** — Erez, 2026-11-26: it should be "more up-front", "more square and significant", like "the bold type in the scorecard". The winner is the one thing in the dialog that cannot be defaulted, so it goes first and largest. D103 said the winner "stays" radio buttons; that sentence is what this reverses, and the decision is superseded whole because a decision is not reversed in part.
Supersedes: D103

Source: [tasks/fighter-name-and-winner-up-front.md](../tasks/fighter-name-and-winner-up-front.md)

## D154 · 2026-11-26 · The bout dialog's matches drop over the form; Escape or leaving the box closes them

**Decision** — In the bout dialog the matches for a side are drawn over what is below the box (`ul.found.drop`, as the fighter form's are, D44), and only while that side's list is open: typing, Down, or going back into a box that holds text opens it; Escape, leaving the box, or choosing closes it and keeps the text. Escape with no list open is the dialog's Cancel, as before. With the list closed, Enter judges the text as Save does (D38) and never takes a match that is not showing. "+ Fighter" is the list's last row and also a line of its own under the box, so it is there either way.
**Rejected** — A close button on the list: Escape and a click elsewhere are how every other list closes, and the list's corner is where the last match's record is. Leaving the list in the flow with fewer matches: five still push the form.
**Why** — Erez, 2026-11-26: "the dialog breaks when the dropdown is large", and "how do I close the dropdown? there's no X or whatever, I have to backspace".

Source: [tasks/fighter-name-and-winner-up-front.md](../tasks/fighter-name-and-winner-up-front.md)

## D155 · 2026-11-26 · A chosen fighter stays in the search box, typed over to change; "Edit" beside the record opens their own form

**Decision** — D152 as it stood, restated: each side of the bout dialog is one box at all times; with a fighter chosen it holds their name in bold with their record under it; going into the box, or choosing with the cursor in it, selects the name; typing that leaves anything but that name un-chooses and searches (`sideTyped`); a name typed back in full is the fighter again on Save (D38); a finalised bout's box is read-only (D30). Added: "Edit" beside the record opens the fighter form on that fighter (`new FighterForm(chosen, …)`, the form the fighters page opens), over the bout dialog; what it saves is shown at once, the fighter still chosen. It is there on a finalised bout too, since it changes the fighter and not who fought.
**Rejected** — What D152 rejected and still does: a "change" button, and choosing as you type. Leaving the fighter's details to the fighters page, which D152 chose: Erez asked for the opposite once he had used it. Editing the details inline in the bout dialog: a second copy of the fighter form.
**Why** — Erez, 2026-11-26: the record "is incorrect, I want to change, or maybe her colors or weight is different as it 99% always is. no where do open the dialog". The weight and colours are tonight's, so the moment they are known is while the bout is being made.
Supersedes: D152

Source: [tasks/fighter-name-and-winner-up-front.md](../tasks/fighter-name-and-winner-up-front.md)

## D156 · 2026-11-26 · "Edit bout" on the scorecard; the card as typed stands unless the rounds change

**Decision** — The scorecard's bar has "Edit bout", final or not, opening the same bout dialog the event page opens. Before it opens, a card with unsaved points is saved as Save progress would. When the dialog closes, whatever its answer, the bout and the reference lists are read again; the points in the boxes are kept as typed when the scheduled rounds are what they were (`typedCardStands` in `front/scorecard.ts`), and read again from what is stored when they changed, since the card then has other rows. The API is unchanged: a draft's fighters may change and its rounds stand, the changed side's snapshot being retaken at the next save (D32); a finalised bout's may not (D30).
**Rejected** — Reading the whole card again every time: a round with one box typed, which the rules will not save yet, would be lost for having fixed a name. Refusing to open until every box can be saved: the wrong fighter is noticed in the middle of a round. A link to the event page's dialog: that is the trip he asked not to make.
**Why** — Erez, 2026-11-26: "that's not Takoma Inoue I want but his Brother, but I can't edit the name other than closing the fight and going back to the event page".

Source: [tasks/fighter-name-and-winner-up-front.md](../tasks/fighter-name-and-winner-up-front.md)

## D157 · 2026-11-26 · The chosen name's selection is not checked in Safari

**Decision** — The review line "A chosen box clicked into in Safari → the whole name is selected" is dropped unchecked and stays unticked. The mouseup guard written for Safari stays in the code; nobody will run it there.
**Rejected** — Trying it in Safari before calling the task done.
**Why** — Erez, 2026-11-26: "Drop the Safari, not gonna bother with it for something that is a personal project."
Not in scope: checking the app in Safari

Source: [tasks/fighter-name-and-winner-up-front.md](../tasks/fighter-name-and-winner-up-front.md)

## D158 · 2026-11-26 · The click that comes back from another window is told by the box's own blur and focus

**Decision** — A box that is still the document's focused element at its own blur was left with the window, not for another control (`#away`). The focus event that follows on that box is the return, and its time is kept (`#back`). A mouse press on the box is taken as the one bringing the focus, so its mouseup does not put the caret down over the selected name, when the box did not have the focus, or the return was less than 250 ms before the press (`pressEnters` in `front/entry.ts`), or the return's focus event has not arrived yet. All of it is inside `fighterField`. A return by the keyboard followed by a later click places the caret, as any click in a focused box does.
**Rejected** — Listening to the window's own blur and focus: a listener outside the dialog to add and remove, for what the box's events already say. Selecting the name on every click in a chosen box: there would be no way to put the caret in the name to mend a letter. `document.hasFocus()` at the press: the window already has the focus again by then.
**Why** — Erez, 2026-11-26, having tried the review's open line: "I left the mouse in the middle of the name, went out and back, clicked and it just placed the caret at the start so anything I typed went in front of the name, so replacing joe with james became 'jajoe'". The 250 ms is the span of one click: the return and the press are the same act of the hand.

Source: [tasks/fighter-name-and-winner-up-front.md](../tasks/fighter-name-and-winner-up-front.md)

## D159 · 2026-11-28 · The gate and the compilers are the plugin's files; this repo's values are in unities.json

**Decision** — Upgrade to the 2026-11-22 runbook (0.6.5) by its 5.5. `.claude/hooks/check-unit.mjs`, `.claude/hooks/check-unit.test.mjs`, `scripts/compile-record.mjs` and `scripts/compile-changelog.mjs` are byte-for-byte copies of the plugin's files, with their hashes in `.claude/hooks/unities.manifest.json`. What was this repo's block in the gate (staging, roles, required roles, base, release files, the Deno invocation of the compilers) is `.claude/hooks/unities.json`. The local `isNew` in the gate and the local test that pinned it are dropped, not carried into the copy.

**Rejected** — Carrying `isNew` into the new copy, which the gate's manifest check would refuse as a planted file edited in place. Raising it as a task in the plugin's repository, since the master already does what D51 asked, by another rule: a section is the scene's unless the base held it word for word. Staying on 0.5.5 with hand-patched copies.

**Why** — D51 said the fix belonged in the master, and it is there now. The old and the new gate were run on the same three scenes in scratch clones of this repo (a source-only probe; a hand-edited `CHANGELOG.md`; a record with no reader appended to this file, which holds earlier records without one) and gave the same refusals, the last naming one record and not the earlier ones. With no local change left, the next upgrade is a copy and not a patch.

Supersedes: D51

Source: [tasks/00-skeleton.md](../tasks/00-skeleton.md)

## D160 · 2026-11-28 · The gate runs both compilers with one Deno invocation

**Decision** — `run` in `.claude/hooks/unities.json` is `deno run --allow-run=git,/bin/sh --allow-read --allow-env`. The gate uses it for the changelog compiler's dry run and for `compile-record.mjs --check` alike, so the record check, which the old copy ran with `--allow-read` alone, now runs with the same line. That line is the old gate's changelog invocation less `--allow-write=CHANGELOG.md`: the gate only ever asks the changelog compiler for a dry run, which writes nothing, so the gate's calls no longer carry a write permission at all. `deno task record` and `deno task changelog` keep their own, narrower lines.

**Rejected** — Leaving `run` out, which makes the gate call the compilers with `node` and so makes every commit here depend on Node. Editing the planted gate to keep two invocations, which the manifest check refuses.

**Why** — The configuration has one `run` for both calls, and it must be enough for the wider of the two. The changelog compiler needs git, and Deno 2.9's `execSync` needs `/bin/sh` and full `--allow-env` (this file's Notes). The record compiler reads `tasks/`, the two compiled files and the configuration and does nothing with the extra permissions. Still no `-A`, and `tests/unities-config.test.ts` says so.

Source: [tasks/00-skeleton.md](../tasks/00-skeleton.md)

## D161 · 2026-11-28 · This scene's test is of the configuration, not of the scripts

**Decision** — `tests/unities-config.test.ts` reads `.claude/hooks/unities.json` and states what it must mean here: the staging is strict; `server/`, `front/`, `scripts/` and `mod.ts` are source; `tests/`, the docs and the task files play their roles; `docs/reference/`, `tasks/README.md`, `tasks/_template.md` and the gate's own files play none, and every path it names is held to exactly its roles, because the gate tests each role on its own and a source path that also matched `test` would be its own test; a release touches `CHANGELOG.md` and `deno.json` only; the compilers are run by Deno without `-A`. It also checks each planted script against its hash in the manifest.

**Rejected** — A test of `"plan": false`, the one setting the record compiler reads, which this repo does not use. Re-testing the gate's behaviour under `tests/`, which the gate's own 84 tests do and which would be a second copy to keep.

**Why** — `scripts/` is source here, so the scene needs a change under `tests/` (D50). What this scene changes that is the repo's own is where its values live; a typo in a regular expression in the JSON would silently change what counts as a complete scene, and nothing else would notice. The hash check is the same comparison the gate makes, but the gate makes it only when a scene touches a planted file; the test makes it on every `deno task test`.

Source: [tasks/00-skeleton.md](../tasks/00-skeleton.md)

## D162 · 2026-11-28 · deno lint leaves out .claude/

**Decision** — `lint.exclude` in `deno.json` names `.claude/`, as `fmt.exclude` already does. The planted `scripts/compile-record.mjs` and `scripts/compile-changelog.mjs` stay linted; they pass.

**Rejected** — Fixing the five problems `deno lint` reports in `.claude/hooks/check-unit.mjs` and `.claude/hooks/check-unit.test.mjs`, which would be editing planted files, and the gate refuses that. Leaving `deno lint` failing on files nobody here may change.

**Why** — Erez asked on 2026-11-28 whether the plugin requires its files to pass a linter. It does not: neither the runbook nor the skill mentions one. The files are the plugin's, written for Node, and are held to their own tests and their hashes, not to this repo's lint rules. A lint run that always fails on them hides a real finding in the code that is this repo's own.

Source: [tasks/00-skeleton.md](../tasks/00-skeleton.md)

## D163 · 2026-11-28 · A TBRB list is known by its class's limit in pounds

**Decision** — The parser reads each class's limit from its heading ("Junior Welterweight (140lbs/63.5kg)" is 140) and gives that, not the name; the store matches it to `weight_class.lbs`. Heavyweight's "+200lbs" is the class with no limit, null, as in the table.
**Rejected** — Matching the board's class names to the app's, with a table of synonyms ("Junior Welterweight" for Super Lightweight, "Strawweight" for Minimumweight).
**Why** — The board's names differ from the app's in seven of seventeen classes, and its capitalisation varies from heading to heading ("JUNIOr Middleweight"). The limit is the same number on both sides and is what a class is.

Source: [tasks/12-tbrb-current.md](../tasks/12-tbrb-current.md)

## D164 · 2026-11-28 · The TBRB parse is all or nothing

**Decision** — Anything the parser does not understand throws: a row without a rank or a crown, a rank or a name twice in one list, an empty list, two lists for one class, a heading with no table under it. A page with no class headings gives no lists, which the daily script will treat as a failure. A crowned row named "Vacant", or empty, is a vacant title and stores no champion.
**Rejected** — Keeping the classes that parse and skipping the ones that do not.
**Why** — TBRB.md: a changed page must store nothing rather than a wrong list, and a missed day costs nothing because the next run catches the change. A list stored half-read would decide some bout's rank silently.

Source: [tasks/12-tbrb-current.md](../tasks/12-tbrb-current.md)

## D165 · 2026-11-28 · The page is read with regular expressions, not an HTML parser

**Decision** — `server/tbrb/parse.ts` finds headings, tables, rows and cells with regular expressions over the page's text.
**Rejected** — A DOM parser such as deno-dom, which would be a new dependency, paid twice (CLAUDE.md, D1).
**Why** — The page is generated by WordPress and TablePress and is regular: an `<h2>` per class and a table of `column-N` cells. The all-or-nothing rule above catches the day it changes, and the fixture is refreshed then.

Source: [tasks/12-tbrb-current.md](../tasks/12-tbrb-current.md)

## D166 · 2026-11-28 · A TBRB page must give the board's seventeen classes, each under its own heading

**Decision** — The parser knows the seventeen limits the board ranks (Heavyweight, then 200 down to 105) and throws unless the page gives each once. Any `<h2>` that names a weight is a class heading and must give its limit as "(Nlbs/" or "(+Nlbs/"; every table must sit under a class heading, and every class heading over exactly one table. Rows are split at each `<tr>` across every `<tbody>`, not matched to their `</tr>`; the ranks must run 1, 2, 3 … after the champion. A champion's row named "OPEN (…)" — how the board writes a vacant title, "OPEN (since Naoya Inoue abdicated 1/16/2023)" — or "Vacant…" or empty, crowned or not, is a vacant title and stores no champion; a ranked row named either way throws. A named entity is decoded when a name can hold it (accented letters, quotes, dashes) and any other throws, as does one with no semicolon; every entity is decoded in one pass, so `&#038;eacute;` is the text "&eacute;". Only a class heading's text is decoded strictly: any other heading is only looked at, so a maintenance page's "&raquo;" gives no lists rather than an error.
**Rejected** — Taking whatever headings match and returning that many lists, which is what the first draft did: a heading written "(112 lb/51kg)" dropped Flyweight without an error. A count of seventeen without the limits, which a missing class and a stray one would pass.
**Why** — The two reviews of 2026-11-28 found that the earlier drafts broke D164 in these ways; the second found that ten of the fixture's seventeen titles are "OPEN (…)", which the first draft would have stored as champions named so. The limits are not the board's names (D163) and are as fixed as the classes; a new class would be a change the parse should stop on.

Source: [tasks/12-tbrb-current.md](../tasks/12-tbrb-current.md)

## D167 · 2026-11-28 · The fetch is the daily script's; the parse is its own module

**Decision** — `server/tbrb/parse.ts` only parses. Fetching the page is `scripts/tbrb-daily.ts`'s job, and task 13's tool hands the parser a pasted page or one it fetched. The saved pages live in `tests/fixtures/tbrb/`, as the other imports' fixtures live in `sheet/` and `v1/`, and `deno.json` leaves `tests/fixtures/**/*.html` out of `deno fmt` so a saved page stays byte for byte as fetched.
**Rejected** — `server/tbrb/scrape.ts` fetching and parsing in one, as TBRB.md had it; fixtures loose in `tests/fixtures/`; formatting the saved page.
**Why** — `server/` holds what is testable with nothing running, and the parser is shared by the daily run and the history tool. `deno fmt` reindents HTML, and a fixture is a regression only if it is the page as served.

Source: [tasks/12-tbrb-current.md](../tasks/12-tbrb-current.md)

## D168 · 2026-11-28 · Step 12 shows as done in PLAN.md from its first record

**Decision** — This step is built in several commits, each with its own `## What was done`. The record compiler (`scripts/compile-record.mjs`, the Unities plugin's file, not edited here) marks a task done once it has one, so `docs/PLAN.md` shows step 12 done from this commit while five acceptance boxes are open. That is left as it is here and raised with Erez; the boxes, not the PLAN line, say what is left.
**Rejected** — Building all of step 12 in one commit; splitting it into task files of its own; editing PLAN.md by hand, which the gate refuses.
**Why** — Steps 04 and 05 had two records each in the same way. The fix, if one is wanted, is the plugin's: a step with open boxes not shown as done.

Source: [tasks/12-tbrb-current.md](../tasks/12-tbrb-current.md)

## D169 · 2026-11-28 · A TBRB list is stored only when it changed, and a same-day change replaces that day's

**Decision** — `server/tbrb/store.ts` compares each class's parsed list with that class's last stored list on or before the run's date. The same fighters at the same ranks, champion included, store nothing; anything else is stored under the date, so a title falling vacant or being filled is a change. When the last list is already dated that day, the new one replaces it, unless it is the list before that day's, which it then simply restores: that day's list goes and nothing is stored. A run dated before a class's latest list is refused with nothing stored; the daily run only adds the newest list, and filing older ones is task 13's. All the classes are stored in one transaction or none. The date is the machine's own calendar day.
**Rejected** — A list every day whatever changed; a same-day change back stored as a second copy of the day before's list, and an earlier `--date` stored ahead of a later identical list, both of which the first draft did (the review below); two lists for one class on one date, which the table's `UNIQUE (snapshot_date, weight_class_id, fighter_name)` would refuse anyway when a name stays; keeping the classes stored before a failure; the date in UTC.
**Why** — TBRB.md: one dated copy whenever a list changes, and the standing for a fight is the last list on or before it (D25), which wants one list per class per day. A list replaced the same day was never the standing for a whole day. The day is the user's: the run is on his laptop, and a fight's date is the local date of the event.

Source: [tasks/12-tbrb-current.md](../tasks/12-tbrb-current.md)

## D170 · 2026-11-28 · The daily run is a launchd job on the laptop until deploy

**Decision** — Until step 14 the daily run is `scripts/tbrb-daily.plist`, a launchd job on Erez's laptop, writing to the laptop's `data/boxing.db`; at deploy it moves to the systemd user timer on the Atrium machine. The acceptance box for the systemd timer is met at step 14, not here. The job runs at 12:00, or at the first wake after.
**Rejected** — The systemd timer on the Atrium machine now, which would fill a database the deploy replaces with the laptop's; running it by hand until deploy, which loses any list the board replaces between two runs.
**Why** — Erez, 2026-11-28: "launchd on laptop", choosing between the two Claude offered. The board shows only the current list, so a list it replaces before the next run is gone; a job that runs every day keeps that rare.

Source: [tasks/12-tbrb-current.md](../tasks/12-tbrb-current.md)

## D171 · 2026-11-28 · A bout's copied TBRB rank is re-read when a list or a link changes it, in this step's linking commit

**Decision** — The rank copied into a bout at first save (SPEC §7) is re-read whenever something changes what `rankAsOf` would answer for it: a list stored for the bout's class on a date that now governs the bout (the daily run, the history tool), or a name linked to one of its fighters. That re-read is built in this step's next commit, with linking, because both need it; this commit stores lists and re-reads nothing. Until then a bout dated the day of a run and first saved before that run keeps the rank of the list before. Bouts dated before every newly stored list are never touched.
**Rejected** — Re-reading only when task 13's history is filed, as D25 words it; building the re-read in this commit, before anything links a name.
**Why** — The reviewer of this commit found the re-read named as "still this step's" with no box or decision saying so. D25's reason, that a rank frozen before its list existed is wrong, holds just as much for a list stored the day of the fight or a name linked after the bout was saved. This extends D25 to those two cases and does not reopen it.

Source: [tasks/12-tbrb-current.md](../tasks/12-tbrb-current.md)

## D172 · 2026-11-28 · An unlinked TBRB name can be hidden, and a hidden name is kept and can still be linked

**Decision** — The linking page lists the names on stored lists that link to no fighter. Each can be marked as not one of Erez's fighters, which hides it from that list; the mark is a row in a small table of its own, and the name's ranking rows stay exactly as stored. Hidden names are listed apart on the same page, where any of them can be unhidden or linked, so a boxer first seen later (an old event watched afterwards) is linked from there and gets every ranking already stored for that name.
**Rejected** — Listing every unlinked name always, which grows with every new list and buries the names that need linking; deleting a name's ranking rows when it is hidden, or not storing names that match no fighter, either of which loses rankings a later link would want.
**Why** — Erez, 2026-11-28: "A small database is always preferrable to losing data. I may go back to an old 2023 event or something and those names will then need to be fetches, but I don't want the list to just bloat." Of the 175 names on the 2026-11-28 lists, about 78 are no fighter in the database.

Source: [tasks/12-tbrb-current.md](../tasks/12-tbrb-current.md)

## D173 · 2026-11-28 · The linking page suggests close spellings, not only the exact name; a suggestion is never a link

**Decision** — Beside each unlinked name the linking page offers the fighters it may be: the one whose full name is exactly the board's first, then those whose name is close. Close is judged on the two names without case, accents or punctuation, with one sound written two ways made one ("ks" and "x", "y" and "i", double letters): the last name the same within one letter (two from eight letters), the first name within one letter (two from eight letters, three from twelve) or an initial of it, middle names on either side left out (`server/tbrb/suggest.ts`). Nothing is linked until Erez clicks. This does not reopen D14: D14 rejected fuzzy matching for links, which attach a ranking without anyone looking; a suggestion is shown and confirmed, and the link it leads to is still an exact alias.
**Rejected** — Exact full names only, which Claude offered first and Erez answered "There should be some leeway"; a looser match that would offer a different man ("Jose Miranda" for "Jason Mariner"); linking a close match without a click.
**Why** — Erez, 2026-11-28: "If I wrote Olexandr Usyk as Alexander Usyk, then at least make an effort to match those rather than ignore it. Not to the level of suggesting Jose Miranda to Jason Mariner, but if it's 'close enough' then it may be the same guy just incoorectly entered." On the 2026-11-28 lists and the database as it stood, 33 of 98 unlinked names get a suggestion, 18 of them exact.

Source: [tasks/12-tbrb-current.md](../tasks/12-tbrb-current.md)

## D174 · 2026-11-28 · A TBRB name travels in the request body, not the path

**Decision** — Linking and hiding are `POST /api/tbrb/names/link` and `PUT /api/tbrb/names/hidden`, each with the name in its JSON body.
**Rejected** — The name in the path (`/api/tbrb/names/:name/link`).
**Why** — The board's names hold spaces, apostrophes, commas and full stops ("Lamont Roach, Jr."); a body carries them as they are stored, with nothing to encode or decode on either side.

Source: [tasks/12-tbrb-current.md](../tasks/12-tbrb-current.md)

## D175 · 2026-11-28 · A merge re-reads the target's bouts

**Decision** — `POST /api/fighters/:id/merge/:targetId` re-reads the copied rank of every bout of the target's, its own and those moved from the duplicate, in the merge's transaction, after the TBRB rows move. A side with no snapshot and a bout at a contracted weight stay as they are, as in every re-read.
**Rejected** — Leaving the merge out, as this commit's first draft did and its record said ("raised with Erez, not built").
**Why** — D171 re-reads whenever something changes what `rankAsOf` would answer, and a merge does: the target gains the duplicate's linked rows. The reviewer of this commit found the gap named but not decided. The database holds such duplicates now ("Oleksandr Usyk" and "Olexandr Usyk"), so the first merges will be of fighters the board ranks.

Source: [tasks/12-tbrb-current.md](../tasks/12-tbrb-current.md)

## D176 · 2026-11-28 · The TBRB names are a page of their own, in the header

**Decision** — The linking page is `/tbrb`, linked from the header as "TBRB" beside Events and Fighters. Names with a suggestion come first, since they are a click away; the rest follow by name, and a filter finds a name by its words. Each suggestion is its own button with the fighter's record beside the name, so two fighters of one name can be told apart; "Another fighter…" finds any fighter by typing, as the bout form does; "Not mine" hides. Hidden names sit folded under "Hidden". It has the fighters page's look; it was not part of a design pass.
**Rejected** — A dialog off the fighters page, which would hide the list behind a click on another page; a page under `/fighters`; the names in plain name order, which would bury the 33 a click would settle among the 65 that need a search or a hide.
**Why** — It is a list Erez works through and comes back to as each new list brings names, so it wants a place he can reach from anywhere; the header holds the app's places.

Source: [tasks/12-tbrb-current.md](../tasks/12-tbrb-current.md)

## D177 · 2026-11-28 · Every letter on the fighters page starts folded, and a folded letter is its row alone

**Decision** — `/fighters` opens with every letter folded. A folded letter shows the letter, its count and "open", and nothing under it; its last names are no longer listed. Opening and folding one letter is as before.
**Rejected** — Every letter open at first, as D95 had it; a folded letter listing its last names, as D94 had it, which with 1,294 fighters still fills the page; opening the first letter, as the events page opens the newest year, since no letter is the one most wanted.
**Why** — Erez, 2026-11-28: "The fighters page is huge, fold all the letters like the event page". A folded year on the events page is its row alone. This supersedes D95's "Every letter starts open" and D94's last sentence; the rest of both stands.
Supersedes: D94, D95

Source: [tasks/fighters-folded.md](../tasks/fighters-folded.md)

## D178 · 2026-11-28 · A merge keeps the record of whichever copy fought last, and adds nothing (supersedes D28 and D31 in part)

**Decision** — Merging a duplicate into a target leaves the target with the stored record of whichever of the two fought last, where a fight is a finalised bout or a kept result of a deleted one (D57), dated by its event. That record already counts every fight of the other copy, which all came before it, so nothing is added. A copy with no such fight loses to one with one; with none on either side, or both last fighting the same day, the target's record stands. The preview gives each copy's last fight (`last_fought`) and whose record is kept (`record_from`); the dialog says it in a sentence and its button is "Merge". What this replaces is only the record a merge leaves: D28's "leaves the target's record as it was" and D31's sum of the duplicate's results, and D61 whole. The rest of D31 stands: the approval is still `?records=add`, a merge without it is `409` with the preview, the answer is the preview carried out, and D31's guarded bout delete is untouched. The kept results' rows still move to the target, as D57 and D62 have them; D61's reason for adding their results, a recompute agreeing with the stored record, does not apply while the record is a typed-in career rather than one rebuilt from bouts.

The rule rests on a stored record being the career as of that copy's last fight, which the imports make it and which a fighter typed in with his record as it stands also is. It can count a fight too few in one case: the copy that fought last had its record typed in before a fight the other copy then had scored in the app, so finalise moved only the other copy's record. The app does not keep when a record was typed, so it cannot tell that case from an import's; the preview shows both records and both last fights, and the fighter's Edit corrects the record after. Erez to say whether that is good enough (asked 2026-11-28).
**Rejected** — Adding the dropped copy's app-scored fights that came after the keeper's record was typed, which needs a date the app does not store; D31's and D61's sum, target plus the duplicate's results, which counted six of the seven merges of 2026-11-28 twice; the larger of the two records, which a later loss or draw would make wrong; a choice in the dialog between keeping and adding, which puts the arithmetic back on Erez each time.
**Why** — Erez, 2026-11-28: "Yes, change and fix", to Claude's reading that a fighter's stored record is cumulative, so the copy that fought last holds the other's fights already. It is right on all seven of that day's merges: six where the target fought last and one, Gary Russell Jr., where the duplicate did.
Supersedes: D61

Source: [tasks/merge-keeps-the-newer-record.md](../tasks/merge-keeps-the-newer-record.md)

## D179 · 2026-11-28 · A fight a merge misses in the rare case is put right by hand

**Decision** — D178 stands as it is for the one case it can get wrong (the copy that fought last had its record typed in before a fight the other copy then had scored in the app). The merge preview shows both records and both last fights; if the merged record misses a fight, Erez corrects it with the fighter's Edit. The review's two open lines on that case are answered by this, not by a change to the merge.
**Rejected** — Storing when each record was typed in, so the merge could add such fights itself; a choice in the merge dialog (rejected in D178).
**Why** — Erez, 2026-11-28, asked whether fixing it by hand is good enough: "Good enough". The case needs a duplicate entered with a stale record and then scored in the app, which the imports did not make and the fighter form's duplicate check (D43) makes rare.

Source: [tasks/merge-keeps-the-newer-record.md](../tasks/merge-keeps-the-newer-record.md)

## D180 · 2026-11-29 · A bout's rank on the scorecard is checked when step 13 has filled past lists

**Decision** — Box 4's fighter card half is checked: Erez saw Usyk as champion and Fury fourth at heavyweight on 2026-11-29. The scorecard half is checked by step 13's verification, on a past bout whose rank the back-fill reads from an archived list; box 4 stays open until then.
**Rejected** — Scoring a fight dated on or after 2026-11-28 now, out of order, to see a rank from the one stored list.
**Why** — The only stored list is dated 2026-11-28, and a bout's rank is the last list on or before its date (D25, D58), so no bout yet has one: the database holds no bout with a rank and none dated on or after that day. Erez scores in order and is at May 2026; the first ranks he will see on a scorecard come from step 13's lists.

Source: [tasks/12-tbrb-current.md](../tasks/12-tbrb-current.md)

## D181 · 2026-12-01 · Two fighters the board ranks equal share the rank (supersedes D164 and D166 in part)

**Decision** — The parser accepts a tie as the board writes it: a rank the same as the one above it, and the rank after a tie its place in the list ("5, 5, 7"; "1, 1, 1"). Any other repeat or gap still throws, so "5, 5, 6" and the board's misprint of 2023-01-24 ("1 … 5, 7, 8, 9, 9, 10" at 140 lbs) stop the page. Tied names are stored in the page's order and read back in it, so the same tied list is the same list the next time. What changes is only D164's "a rank twice in one list" and D166's "the ranks must run 1, 2, 3 …"; the rest of both stands.
**Rejected** — Refusing a tie and fixing the page by hand before pasting; storing each row's place in the list instead of the printed rank, which would make one of two equals a rank lower than the board put him; accepting any non-decreasing run, which would let the misprint through.
**Why** — Erez, 2026-12-01: "Accept ties", to Claude's finding that the archive.org capture of 2023-01-24 ranks two cruiserweights fifth. The board ranks equals equal; the scorecard should say what the board said.

Source: [tasks/13-tbrb-history.md](../tasks/13-tbrb-history.md)

## D182 · 2026-12-01 · A list filed in the past goes through the daily run's rule, and a later copy of it goes

**Decision** — The history tool files each class's list through the same per-class rule as the daily run (`storeClass` in `server/tbrb/store.ts`): stored only if it differs from the class's last list before the date; a different list under that very date is replaced, and one that is then the same as the list before leaves only that one (D169). A list filed in the past can make the class's next list a copy of the one now standing from its date; that later list goes, since the change it recorded happened on the earlier date. The daily run still refuses a date before a class's latest list. All seventeen classes are filed in one transaction, or none.
**Rejected** — Storing every filed page whole, whatever it repeats, which would leave runs of identical lists and break D169's one list per change; keeping a later copy, which would date a change to the day it was first seen rather than the day it is now known by; a separate rule for the past.
**Why** — D169 makes the table one dated list per change, and the history tool fills in what happened before what is stored. The step 12 review found the same case for `--date` (a later list left redundant); the daily run answers it by refusing, the history tool by dropping the copy.

Source: [tasks/13-tbrb-history.md](../tasks/13-tbrb-history.md)

## D183 · 2026-12-01 · A page is previewed by filing it and rolling it back, and filed from the HTML the preview read

**Decision** — `POST /api/tbrb/snapshots/preview` runs the filing itself inside a transaction that is always rolled back (`rehearse` in `server/db/connection.ts`), and answers what it did: per class, the rows with the fighter each name links to, stored or the same as the list before, replaced, the later copy dropped, and how many bout ranks change. Its answer carries the page it read, `html`, and the page sends that back to `POST /api/tbrb/snapshots` to file it, so a page fetched from an address is fetched once and what is filed is what was shown.
**Rejected** — A second code path that only predicts the outcome, which could disagree with the filing; a `dry_run` flag on `POST /snapshots`; fetching the address again to file it, which costs archive.org's wait twice and could file a page other than the one shown.
**Why** — The acceptance asks to see what was parsed before committing it; a rehearsal through the same code cannot say anything the filing would not do.

Source: [tasks/13-tbrb-history.md](../tasks/13-tbrb-history.md)

## D184 · 2026-12-01 · The server fetches a page from an address as served, and an address that fails is 502

**Decision** — `{date, url}` takes an http or https address, which `server/tbrb/fetch.ts` fetches (two minutes' wait; archive.org can be slow) and hands to the parser as served. An archive.org capture is read with archive.org's toolbar and rewritten links; the address is not rewritten to the raw capture (`…id_/`). The daily script fetches through the same module. A page that does not answer 200, or no answer, is `502` with the reason; a page the parser does not read is `400` with the parser's reason, and one with no lists `400`.
**Rejected** — Rewriting archive.org addresses to their raw form, which the parser does not need: a capture as shown parses (`tests/fixtures/tbrb/archive-2024-06-14.html`); fetching in the browser, which the page cannot do across origins; `file://` addresses, which would let the API read any file on the machine.
**Why** — D167 keeps the parser apart from the fetch, and one fetch serves both. The daily run's changes with it: it now waits two minutes rather than 60 s and sends the user-agent `boxing-clever-tbrb` rather than `boxing-clever-tbrb-daily`. The longer wait costs the daily run nothing, since tbrb.org answers in a second, and one user-agent names the app to both sites.

Source: [tasks/13-tbrb-history.md](../tasks/13-tbrb-history.md)

## D185 · 2026-12-01 · The date filed is the one Erez gives, and not after today

**Decision** — The date of a filed page is the date in the request; nothing is read from the page or the capture's address on the server. A date after today is refused (`400`), since a list dated ahead would stand in front of the daily run's, which only adds the newest.
**Rejected** — Taking the archive.org capture's timestamp as the date, which is when the page was seen, not when the list was issued; reading a date from the page, which carries none in a form the board keeps to.
**Why** — The acceptance: "give it its date". The page may suggest the capture's day; the choice is Erez's.

Source: [tasks/13-tbrb-history.md](../tasks/13-tbrb-history.md)

## D186 · 2026-12-01 · The board's text archive is its own task, after step 13

**Decision** — tbrb.org's own archive, a list a month from 2012 to October 2023 written as text on one page, is not read in step 13; `tasks/tbrb-text-archive.md` holds it.
**Rejected** — A second format in step 13; leaving the years before 2023 without ranks for good.
**Why** — Erez, 2026-12-01: "Later, own task". Step 13's promise is the gap from 2023, which archive.org's captures of the page cover.

Source: [tasks/13-tbrb-history.md](../tasks/13-tbrb-history.md)

## D187 · 2026-12-01 · The history tool is a page of its own under /tbrb, and a capture's address suggests the date

**Decision** — The tool is `/tbrb/history`, "File a past list", linked from the TBRB names page's head, not from the header; the header's "TBRB" is marked on it. It takes an address by default, with pasted HTML the other choice. An archive.org address fills the date with the day the capture was taken, until Erez types one; a typed date is never overwritten, and one he empties counts as not typed. A filled-in day follows the address: another capture moves it, an address with no capture's day empties it, and choosing pasted HTML empties it, since that address is no longer sent. Changing the address, the page, the date or the choice between them drops the preview, as does "Not this one"; the form is locked while a read or a filing runs, so no answer arrives for inputs no longer there. "File these lists" is off when filing would change nothing. After a filing the form empties for the next page.
**Rejected** — A section on the names page, which is a list Erez works through and would grow a form above it; a dialog, which would hide a class-by-class preview of 180 rows in a small box; leaving the date empty for every capture, which makes him copy eight digits out of the address each time; a header link, for a tool used while the gap is walked and seldom after.
**Why** — The promise is minutes per page: paste the address, check the date it suggests, read, file. D185 leaves the date Erez's; the suggestion is shown as "the day archive.org took it" so he can tell it from one he typed.

Source: [tasks/13-tbrb-history.md](../tasks/13-tbrb-history.md)

## D188 · 2026-12-01 · Every page filed is logged, and the history page lists the filings month by month

**Decision** — A new table, `tbrb_filing` (migration 011), keeps one row per filing: the date filed under, the address it was read from (null when pasted), how many classes' lists it stored, took away from that date and dropped as later copies, the bout ranks it changed, and when. It is written in the filing's transaction; a preview, a refused page and the daily run write nothing to it. `POST /api/tbrb/snapshots` with `html` takes an optional `source`, the address, which the page sends when the preview it files was read from one; `GET /api/tbrb/filings` lists them. Under the form, `/tbrb/history` lists every month from January 2023 to this one, each with the pages filed under a date in it or "nothing filed", and a count of months walked. The three pages Erez filed before the log existed are not in it; filing them again stores nothing and logs them.
**Rejected** — Showing only the dates that hold a stored list, which needs no table: a page that repeats the list before it stores nothing and would not show, and the daily run's dates would mix in; filling the log from the stored dates before 2026-11-28 in the migration, which would guess at what was filed and miss the filings that stored nothing.
**Why** — Erez, 2026-12-01, after filing three captures: "how do I keep a track on dates I added?", then "Log of filed pages", chosen between the two Claude offered.

Source: [tasks/13-tbrb-history.md](../tasks/13-tbrb-history.md)

## D189 · 2026-12-01 · The back-fill script re-reads every bout's rank, and is a check that should find nothing

**Decision** — `scripts/tbrb-reread.ts` (`deno task tbrb-reread`) re-reads the copied rank of every classed bout's snapshotted sides from the lists stored now, through the same `rereadRanks` as each filing, in one transaction after migrating the database as the chamber does, and prints how many sides changed; `--dry-run` runs it rolled back (`rehearse`), prints how many would, and writes nothing at all: a database a migration behind is refused (`pendingMigrations` in `server/db/migrate.ts`) rather than migrated. Either way a path with no database at it is refused, not created. It does not list which bouts, and it takes no date range. Because each filing, link and merge already re-reads what it governs (D171, D175), on Erez's database it finds nothing: run on a copy, 0 changed, with 142 bouts holding a rank.
**Rejected** — A dry run that migrates first, which the first draft did, writing to the database it promised to leave alone and making one at a mistyped path; filling only the ranks that are null, which would leave a rank a later filing made wrong; a range of dates or classes, which nothing needs while the whole database re-reads in a moment; listing every changed bout, which on a database that agrees is an empty list and on one that does not is better read on the scorecards.
**Why** — The acceptance asks for historical bouts back-filled by a script. The filings do that as they go, which is why Erez saw ranks without one; the script is the way to be sure nothing was left behind, after an import or a run of filings.

Source: [tasks/13-tbrb-history.md](../tasks/13-tbrb-history.md)

## D190 · 2026-12-01 · A month of the board's archive is filed one at a time, from its text, which Erez can correct

**Decision** — `server/tbrb/archive.ts` cuts tbrb.org/rankings-archive into its 133 months, each as plain text, a line per class, champion or rank (a numbered HTML list numbered as a browser shows it, from its `start`), and reads a month's text into the seventeen lists, held to the page parser's rules: the board's classes each once (D166), ranks in order (D181, D191), anything it does not understand refused with the line that stopped it (D164). A class is known by a table of the archive's names to limits, "Jr." read as "Junior", since the archive gives no limits (D163's reason for limits holds; the names are matched only to reach them). The forms the archive uses are accepted: a rank from 1, "1. Name", "1 Name", "1: Name", "1.Name"; a champion "Champion: Name" or "Champion Name"; a vacant title "Championship: Open", "Champion: Open" or "Champion: Vacant", in any case and nothing after; a name of letters with spaces, full stops, commas, apostrophes, hyphens and brackets. Anything else that starts like one is refused: "Champion:" alone, "Championship: Name", a champion named "Open …", a bare "Vacant", a rank 0. The history tool gains it as a third source: `GET /api/tbrb/archive` gives the months with why each cannot be read, or null; the page lists them, marked filed, needing correcting or giving no day, and a month chosen puts its text in an editable box and its day in the date. What is read and filed is the text in the box, `{date, text, month, edited}`, through the same store and log as a capture. The log keeps, as the filing's source, the archive's address with the month's title as its fragment, so it says which month was filed whatever day it was filed under, and the picker marks a month filed by it; and whether the text was Erez's correction (`tbrb_filing.edited`, migration 012), which is the page's word, comparing the box with the board's text, not checked by the server. A month's day is filled in as a capture's is (D187): it follows the source until Erez types one. A month is filed one at a time.
**Rejected** — Filing every readable month at once, which Claude offered and Erez declined; skipping the months that need correcting, which would leave sixteen unfiled; correcting misprints in code (a table of known typos), which would hide what the board wrote and grow with every one; accepting "*" or "↑ from 10" in a name, which are notes, not names; a parser over the archive's HTML rather than its text, which Erez could not correct.
**Why** — Erez, 2026-12-01: "One at a time" and "Edit its text", to Claude's two questions. On the page as fetched that day, 115 months read as written; of the other eighteen, two are empty and sixteen hold a misprint that correcting a line or two mends, which the board will not fix.

Source: [tasks/tbrb-text-archive.md](../tasks/tbrb-text-archive.md)

## D191 · 2026-12-01 · A tie may also run on, as the board's archive writes it (supersedes D181 in part)

**Decision** — After two fighters the board ranks equal, the next rank may skip ("5, 5, 7", D181) or run on ("5, 5, 6"), one or the other throughout the list, and is stored as printed: the fighter after a tie that runs on shows as the board numbered him. A list that mixes the two ("1, 2, 2, 3 … 8, 10") or has any other repeat or gap ("5, 4, 7") still throws. The rule is `checkRanks` in `server/tbrb/parse.ts`, shared by the page parser and the archive's. What changes is only D181's "any other repeat or gap throws" for ties that run on; D181's skipping ties and its storing in page order stand.
**Rejected** — Refusing ties that run on, leaving three archive months to renumber by hand; renumbering them to skip, which would store ranks the board did not print; accepting any run that never falls, which would let a mixed or misprinted list through.
**Why** — Erez, 2026-12-01: "Accept as printed", to Claude's finding that the archive writes ties both ways and that eleven months were refused for that alone. The reviewer then found that eight of those eleven were the parser's own error, numbered lists read from 1 when the board started them later; with that fixed, three months write a tie that runs on (Bantamweight in May and April 2023, Heavyweight in June 2019), and the rule stands for them.

Source: [tasks/tbrb-text-archive.md](../tasks/tbrb-text-archive.md)

## D192 · 2026-12-02 · "Filed" shows every day a list was stored, beside the filings, from the lists themselves (supersedes D188 in part)

**Decision** — `GET /api/tbrb/dates` answers every day a list was stored and how many classes it holds (`listStoredDays`, read from `tbrb_snapshot`). Under each month, "Filed" shows the pages filed and then the days lists were stored with no page filed under that day, each as "N lists stored, not through this page". A month with either counts as holding lists, and the heading counts those ("3 of 48 months since Jan 2023"). A day with a filing shows the filing alone, even where that filing stored fewer classes than the day holds, or none. A stored day before 2023, like a filing, opens the list at its month. Nothing says where a stored day came from: it is the daily run's, or a page filed before the log began on 2026-12-01, as Erez's three filings of that day were.
This reverses one reason D188 gave: it rejected showing the stored days because the daily run's would mix in with the filings. They now show, apart from the filings and named as not through the page, since the list is read for which months hold rankings. The rest of D188, the log and what it records, stands.
**Rejected** — Logging the daily run in `tbrb_filing`, which D188 kept out because the log is of what Erez filed, and which would still leave the days stored before; inferring "daily run" from the date (on or after 2026-11-28), which would name Erez's own filings of those days wrongly once he files there; leaving "Filed" as it was, which said November held nothing.
**Why** — Erez, 2026-12-02: "It says that november and december 2026 are not in … but november?", then "Yes, show them". The list's point is which months hold rankings; the lists stored are the answer to that, whoever stored them.

Source: [tasks/filed-shows-stored-days.md](../tasks/filed-shows-stored-days.md)

## D193 · 2026-12-02 · The gate and the compilers start git without a shell, so /bin/sh leaves the permissions

Supersedes: D160

**Decision** — Upgrading to the 0.7.2 runbook, `/bin/sh` is taken out of every Deno invocation of the planted scripts: `run` in `.claude/hooks/unities.json` is `deno run --allow-run=git --allow-read --allow-env`, the two hooks in `.claude/settings.json` and `.githooks/pre-commit` run the gate with `--allow-run=git,deno --allow-read --allow-env`, and `deno task changelog` with `--allow-run=git --allow-read --allow-env --allow-write=CHANGELOG.md`. The rest of D160 stands: one `run` serves both compilers, and the gate's calls carry no write permission. Full `--allow-env` stays, which the 0.7.2 runbook now asks for itself.

**Rejected** — Keeping `/bin/sh`. It still works, but it lets the scripts start a shell, and a shell can start any program.

**Why** — D160 needed `/bin/sh` because the 0.6.5 scripts called `execSync`, which goes through a shell. The 0.7.2 scripts use `spawnSync` with git named and its arguments listed, never through a shell, so Deno no longer needs to allow it. Erez chose to drop it on 2026-12-02, when he approved the upgrade.

Source: [tasks/00-skeleton.md](../tasks/00-skeleton.md)

## D194 · 2026-12-03 · A draft's weight and colours follow an edit of the fighter made from that bout's dialog (amends D32)

**Decision** — `PATCH /api/fighters/:id?bout=<id>` also writes the fighter's weight, unit and colours into that bout's as-of snapshot when the bout is theirs, is a draft, is not marked `no_snapshot`, has their side taken, and no later bout of theirs (by event date, then card order) has been saved or finalised. The bout dialog's "Edit" beside a fighter sends `?bout=` only when that fighter is already the stored bout's fighter on that side; a bout being set up, a fighter being put in, and the fighters page send none, and mend nothing. The record and the TBRB rank in the snapshot stay as the first save took them. A `bout` that is not a positive whole number is `400`; one that does not qualify is ignored and the fighter is still saved.
**Rejected** — D32's "later saves never change it" for every part of the snapshot, which left a weight typed wrong before the first save stored for good (Erez's Cattarall, 146.8 stone). Mending the fighter's latest bout found by the server, without the client naming it (this task's first draft): the reviewer showed it writes today's weight into an older unfinished draft when a new bout is being set up, and misses tonight's draft when a later card is already set up. Retaking the weight and colours at each draft save of the card, which would leave the marquee wrong until the next save. Fields for the weight and colours on the night in the Edit bout dialog, which work for finalised bouts too but add a form (Erez chose the draft-only fix). Mending every draft of the fighter, which would write today's row into a reopened bout from a night long past.
**Why** — The record must be taken once and before the count (§6, §7), which is why D32 freezes the snapshot. The weight and colours count nothing. An edit made from a bout's own dialog says which night it is about, and while that bout is a draft and no later night of theirs is taken, the fighter's row is how they stood that night. The scorecard reads the bout again when the Edit bout dialog closes, so the mend shows there at once.

Source: [tasks/mend-weight-on-the-night.md](../tasks/mend-weight-on-the-night.md)

## D195 · 2026-12-03 · Stone is typed in whole stones; a decimal is refused at the form

**Decision** — `readWeight` in `front/entry.ts` refuses stone input whose stones part is not a whole number, saying a decimal is lbs or kg. Pounds and ounces may still be decimals. `parseStoneLbsOz` in `server/rules/weight.ts` is unchanged (D21 stands), so the Numbers sheet's import reads as before.
**Rejected** — Changing `parseStoneLbsOz` itself, which D21 keeps as v1 read it and the sheet import uses. A plausibility range of pounds for every unit, which would also catch a heavyweight typed in kg but needs limits nobody has set.
**Why** — "S L O" is how stone is typed and shown (D36); a decimal stone count is never what is meant, and the one that happened was a pound weight typed with stone still chosen, stored as 2,055 lbs. With it refused, the fighter form's unit switch keeps the text as typed, so choosing lbs then saves it.

Source: [tasks/mend-weight-on-the-night.md](../tasks/mend-weight-on-the-night.md)

## D196 · 2026-12-03 · Under the marquee's "TBRB" label the rank is "#9" or "Champion"

**Decision** — The scorecard's marquee shows `rankUnderLabel(rank)` (`front/format.ts`): "#N", or "Champion" for 0. `rankText` ("TBRB #N", "TBRB champion") stays where no label says TBRB, as on the fighter card.
**Rejected** — Changing `rankText` everywhere, which would leave a bare "#9" where nothing says whose rank it is.
**Why** — Erez: "there's no reason to write TBRB #9 under the TBRB title, just #9 will do".

Source: [tasks/mend-weight-on-the-night.md](../tasks/mend-weight-on-the-night.md)

## D197 · 2026-12-03 · The marquee's figures and the gap between them shrink with the window

**Decision** — The gap between a marquee's figures is `clamp(1rem, 2.67vw, 2rem)` and the figures' size `clamp(1.15rem, 2vw, 1.5rem)`, both the design's values from a 1,200 px window up. The figures still wrap when even that does not fit.
**Rejected** — Never wrapping (`nowrap`), which would push a long record or colours past the marquee's half on a narrow window. Shortening the labels or dropping a figure, which changes what the design shows. Levelling the first rows instead of the last, which would leave the same gap under the other side's figures, just lower down.
**Why** — The four figures overran their half by a little at a laptop's width (Colours went to a second row). Losing some space between them and a little type size keeps one row, as the design has it, without changing what is shown.

Source: [tasks/marquee-stats-one-row.md](../tasks/marquee-stats-one-row.md)

## D198 · 2026-12-03 · The sheet's undated bouts are dated in the sheet and imported (supersedes D149)

**Decision** — Erez finds the date and place of each event among the sheet's first 240 bouts and adds its `Date/Location` cell to the Numbers sheet, in the form the import already reads. The sheet is then exported and imported again as before; the import's rules are unchanged, so nothing about these bouts is guessed. Erez: "A guy can change their mind, I didn't think that will be of significance as I'd need to pick up those god knows how many events, but now that I see the app in action, it does feel like I should, so I'm changing my D."
**Rejected** — Leaving the 240 out (D149). Importing them under an event with no date, or with a date worked out from the fighters' records, as D149 already rejected: a bout belongs to an event on a day.
**Why** — With each fighter's record as witnessed one click away, 240 scored fights missing from it is a gap Erez now sees in use; the cost (searching out the events) is his to take on, and the import needs no change to take them once dated.
Supersedes: D149

Source: [tasks/sheet-undated-bouts.md](../tasks/sheet-undated-bouts.md)

## D199 · 2026-12-05 · The sheet's MD is a majority draw where the judges' cards are a draw; ND is a no contest (supersedes D143)

**Decision** — D143 stands but for two readings. `MD` in the `Decision` column is how Erez writes a majority draw as well as a majority decision: where the bout's three judges' totals are a draw, it is the draw they give (`MT` for two even and one won, `D` for one each way and one even), and a majority decision otherwise. `ND`, no decision, is `NC`: nobody won, and the record counts it as a no contest. The rest of D143 is unchanged: `3` and `0` are a unanimous decision for the 3; other digits, a bout with no decision, and other spellings (`KBO`, ``Z`che``) are rejected; `D` and `DRAW` are `D`. Erez: "ND is a No Decision, it's a known (No) Decision. … MD is a Majority Draw".
**Rejected** — A decision type `ND` of its own in the app: its record counts it as a no contest's would, and a new code reaches the rules, the scorecard and every page that names a result, for one bout. Reading `MD` with no judges' cards as a draw: those cards are what tell the two apart, and without them a winner's row says it was won. Turning a `D` or `DRAW` whose cards are a majority draw into `MT`: not asked, and the bouts already in stay as they are.
**Why** — Both are spellings Erez uses for results the app already has. The judges' cards, which the import already checks against the Decision cell, are what say which `MD` was meant, so nothing is guessed.
Supersedes: D143

Source: [tasks/sheet-md-draw-and-nd.md](../tasks/sheet-md-draw-and-nd.md)

## D200 · 2026-12-05 · Venues written two ways are made one in the app, after the imports, not in the sheet before them

**Decision** — The sheet is imported with its venues as written. A venue written two ways, by the sheet or by v1, is made one afterwards on a venues page that merges two venues, as the fighters page's merge does for fighters. Erez: "do a normalization after we import everything rather than this".
**Rejected** — Changing the sheet's cells to the spellings already in the database before the import: it fixes only the new venues, while v1's already disagree among themselves (UK and England, three MGM Grands). Matching venues loosely in the import (ignoring region or country, or treating UK and England as one): a guess, where D117 matches on all four parts.
**Why** — The duplicates are mostly v1's and already here, so they need a merge in the app whatever the import does; with one, the sheet's spellings are fixed the same way, once, by Erez, who knows which name is right.

Source: [tasks/venues-page.md](../tasks/venues-page.md)

## D201 · 2026-12-05 · A round with no 10 and one side in blue is that side's, less a knockdown

**Decision** — In a sheet round with no 10, exactly one side's cell in blue text means that side won the round and was knocked down in it: points 10, less one knockdown deduction per point below 10. The other side is read as before (9, less its own deductions). Erez colours the knocked-down fighter's cell blue where he means this. Red decides where a side is red, as D65 has it, a blue other side included; a round with neither side coloured, both red or both blue is still refused.
**Rejected** — Erez colouring those cells red: D65 would read them as fouls, the wrong reason on the scorecard. Reading every uncoloured 9–9 as a knockdown on someone: the sheet does not say on whom, and so not who won the round. A colour of its own for this case: blue already means a knockdown to the import (D63), and this is one.
**Why** — Erez: "A won the round but B scored a knockdown". The app keeps that round as 10–9 with a knockdown deducted from the winner, which is what a blue 9 against a 9 says, once the sheet says which side.

Source: [tasks/sheet-knockdown-in-a-won-round.md](../tasks/sheet-knockdown-in-a-won-round.md)

## D202 · 2026-12-05 · A record's fifth number is no decisions, counted with the no-contests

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

Source: [tasks/sheet-record-no-decisions.md](../tasks/sheet-record-no-decisions.md)

## D203 · 2026-12-05 · A sheet NC scored part of the way with no cell ended between rounds: in the next round, 0–0, no time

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

Source: [tasks/sheet-nc-between-rounds.md](../tasks/sheet-nc-between-rounds.md)

## D204 · 2026-12-05 · A no contest moves neither record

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

Source: [tasks/nc-not-counted.md](../tasks/nc-not-counted.md)

## D205 · 2026-12-05 · NC is shown as ND, No Decision; the code stays NC

**Decision** — The result with no winner is shown as `ND`, "No Decision",
everywhere the pages, the forms and the card's messages name it: the
decision list, the result, the record's figure and boxes, the fighter
card's marks and summary, and a kept result's description. One function
(`decisionShown` in `server/rules/decisions.ts`) turns the code into what
is shown. The code stays `NC` on the wire, in the database and in the
imports; this does not reopen D199, which kept one code for the result
nobody won.
**Rejected** — Renaming the code to `ND`: a migration of the bouts' CHECK
and rows, the API's enum and both imports' tables, for what is a word on the
page. Keeping both NC and ND as results of their own: rejected by D199.
Changing kept results already stored ("…, NC"): their text was written when
the bout was deleted, and is left as it was.
**Why** — Erez: "it should be ND, No Decision". What the user sees is a
label; the code is the contract (SPEC Scoring §5: "the wire carries the
code, never a display label").

Source: [tasks/nc-shown-as-nd.md](../tasks/nc-shown-as-nd.md)

## D206 · 2026-12-07 · A design reader reads each commit that changes source, beside the cold reader

**Decision** — Under the strict staging (D12), every commit that changes source is also read by a design reader (runbook 4.6, Appendix G): `unities:design-reader` in Claude Code, given the staged diff and the task's `## Context` and nothing else of the task file. Each finding it marks as this change's is answered before the commit, by the change (written in as a review item) or by a decision, new or already in the task file, that says why it is left. A finding already in `HEAD` is shown to Erez and goes no further. `.claude/hooks/unities.json` holds `"designReader": true`; `CLAUDE.md` and `docs/working-on-a-task.md` carry the step. A test in `tests/unities-config.test.ts` pins both the configuration and `CLAUDE.md` to yes; a later no is a new decision that rewrites the test. It checks the text of `CLAUDE.md`, because that text is the instruction itself here; no program reads the value.

**Rejected** — No design reader, which was the runbook's default for no view: the cold reader alone, who reads the developer's account and so tends to agree with it. Running the design reader only at release or by hand: in strict, a commit is the scene and the reading belongs to it.

**Why** — Erez chose it on 2026-12-07, when he approved the 0.8.0 upgrade, after he was told the cost: a second reading before each source commit, and findings that a decision already settled, answered by pointing to it. The gate asks for no trace of this reader, so the discipline rests on the instruction and on the `Reviewed by:` line, which may name both readers.

Source: [tasks/00-skeleton.md](../tasks/00-skeleton.md)

## D207 · 2026-12-07 · The deploy restarts Atrium's user service

**Decision** — `scripts/deploy.sh` ends with `systemctl --user restart atrium`, the user service Atrium's own `CLAUDE.md` says it runs as.
**Rejected** — Leaving the restart to be done by hand; `sudo systemctl restart atrium`, the system-service form in Atrium's README, which is not how this server runs it.
**Why** — SETUP.md's four steps include the restart, and the chamber runs inside Atrium's process, so only restarting Atrium loads the new code.

Source: [tasks/14-deploy.md](../tasks/14-deploy.md)

## D208 · 2026-12-07 · The deploy only fast-forwards, and stops at the first failure

**Decision** — `git pull --ff-only`, under `set -eu`: a pull, migration, build or restart that fails ends the deploy there, with a non-zero exit, and nothing after it runs.
**Rejected** — `git fetch` with `git reset --hard origin/main`, which would throw away anything done in the server's checkout by hand; carrying on past a failed step.
**Why** — A restart after a failed build or migration would bring Atrium up on a broken chamber; a server checkout that has drifted is something to look at, not overwrite.

Source: [tasks/14-deploy.md](../tasks/14-deploy.md)

## D209 · 2026-12-07 · The deploy script is tested with stand-ins for deno and systemctl

**Decision** — `tests/deploy.test.ts` runs the real script through `tests/helpers/deploy-sandbox.sh`, which makes a throwaway origin and server clone with real git and puts logging stand-ins for `deno` and `systemctl` first on PATH. The test task's `--allow-run` gains `sh`.
**Rejected** — An environment variable that replaces the restart command, a setting only the test would use; leaving a shell script untested.
**Why** — The test may not write, so the sandbox is made by a shell script it runs, as the TBRB script tests do with `deno eval`; stand-ins on PATH leave the script exactly as it runs on the server.

Source: [tasks/14-deploy.md](../tasks/14-deploy.md)

## D210 · 2026-12-07 · The deploy checks Atrium is still running after the restart

**Decision** — Five seconds after `systemctl --user restart atrium`, the deploy runs `systemctl --user is-active --quiet atrium` and fails, saying so, if Atrium is not running. The test's stand-in for `sleep` returns at once.
**Rejected** — Taking `restart`'s success as the deploy's (the first version, found by the design reader); an HTTP request to the chamber, which sits behind Atrium's login at an address the script would have to be told; a retry loop or a rollback, which the review did not ask for.
**Why** — `restart` returns once Atrium has started, and Atrium imports the chamber as it starts, so a pulled import it cannot resolve ends it a moment later; asking systemd after a pause catches that with nothing to configure.

Source: [tasks/14-deploy.md](../tasks/14-deploy.md)

## D211 · 2026-12-07 · The server's daily run is a user service and timer that run `deno task tbrb-daily`

**Decision** — `scripts/tbrb-daily.service` (oneshot, in `%h/dev/Boxing-Clever-gh`, `ExecStart=/usr/bin/deno task tbrb-daily`) and `scripts/tbrb-daily.timer` (`OnCalendar=*-*-* 12:00:00`, `Persistent=true`), user units as Atrium's own service is. No ordering against a network target; a failed run is tried again instead (the next decision).
**Rejected** — A system unit under `/etc/systemd/system` with `User=`, which needs root to change and is not how Atrium runs; `ExecStart` as `deno run` with the flags written out, which would state the run's permissions a second time beside `deno.json`; `/usr/bin/env deno`, which depends on the user manager's PATH; `After=network-online.target`, which a user manager cannot order against.
**Why** — It mirrors the laptop's job: 12:00, and a missed run made up when the machine is back.

Source: [tasks/12-tbrb-current.md](../tasks/12-tbrb-current.md)

## D212 · 2026-12-07 · The units are tested by reading them

**Decision** — `tests/tbrb/timer.test.ts` reads the two unit files as INI and states what they must mean: when the timer fires, that it catches up, that it is enabled into `timers.target`, and that the service runs, once, the `tbrb-daily` task `deno.json` defines, with an absolute `deno`.
**Rejected** — `systemd-analyze verify`, which is on neither the Mac nor the cloud workspace; no test, as for the launchd plist.
**Why** — The units are what the server runs; what can go wrong in them here is a changed time, a lost `Persistent`, or a service pointing at a task that is gone.

Source: [tasks/12-tbrb-current.md](../tasks/12-tbrb-current.md)

## D213 · 2026-12-07 · A failed daily run on the server is tried again, three times at most

**Decision** — The service has `Restart=on-failure`, `RestartSec=5min`, `StartLimitBurst=4` within `StartLimitIntervalSec=1h`: a run that fails is started again 5 minutes later, up to three more times, then waits for the next 12:00. A page the parser refuses is retried the same way.
**Rejected** — No retry (the first version, found by both readers): the catch-up a `Persistent` timer starts at boot comes as the user manager does, often before the network, and fails at once, so the missed day was lost after all, as was any 12:00 run caught by a short outage; a retry loop inside `tbrb-daily.ts`; retrying without a limit; telling a network failure from a page the parser refuses, which would mean new exit codes for the script.
**Why** — The board shows only its current list, so a day not stored may be a list lost (the 2026-11-28 decision on launchd). Four tries over a quarter of an hour cover a boot or a short outage; a page the parser refuses fails four times quickly and harmlessly, and the limit's hour has passed by the next day's run.

Source: [tasks/12-tbrb-current.md](../tasks/12-tbrb-current.md)

## D214 · 2026-12-07 · The units are linked from the checkout, and the deploy reloads them

**Decision** — SETUP installs the units with `systemctl --user link` from `~/dev/Boxing-Clever-gh/scripts/`, a different `deno` path goes in a drop-in (`systemctl --user edit`), and `scripts/deploy.sh` (task 14) runs `systemctl --user daemon-reload` before it restarts Atrium; `tests/deploy.test.ts` expects the reload.
**Rejected** — Copying the units into `~/.config/systemd/user/` and editing the copy (the first version, found by the design reader): copying again after a pull undid the edit, and a pull that changed a unit left the installed one behind; a separate install step in the deploy for the units.
**Why** — Linked, the unit in use is the repo's; the drop-in is the server's own and no pull touches it; the reload is the one thing that makes systemd read a changed unit, and the deploy already speaks to the user manager.

Source: [tasks/12-tbrb-current.md](../tasks/12-tbrb-current.md)

## D215 · 2026-12-07 · A five-second busy timeout, and transactions that take the write lock at BEGIN

**Decision** — `openDatabase` sets `PRAGMA busy_timeout = 5000` (`BUSY_TIMEOUT_MS`), and `transaction`, `rehearse` and each migration begin with `BEGIN IMMEDIATE`.
**Rejected** — The timeout alone: a plain `BEGIN` takes the write lock at the first write, and SQLite answers a transaction that has read and then finds another process writing with "database is locked" at once, without waiting, since waiting there could deadlock. WAL mode, which lets readers and a writer run together but keeps a `-wal` file beside the database, so copying `boxing.db` alone (SETUP, "The database on the server") would no longer be the whole of it. Retrying in the callers.
**Why** — Every write here is short, a save or a day's lists, so five seconds is far longer than one waits for the other, and short enough that a stuck writer shows as an error rather than a hung request. Taking the lock at BEGIN makes the wait cover every transaction, whatever it reads first.

Source: [tasks/db-busy-timeout.md](../tasks/db-busy-timeout.md)

## D216 · 2026-12-07 · A merge makes the same night at both venues one event

**Decision** — When the duplicate has an event on a day the venue kept already has one, it is one night written two ways: the duplicate's bouts join the kept event's card after its own bouts, in their order, and the duplicate's event is deleted. The merge's preview lists those days. Erez chose it, asked with the real case in front of him: 18 Dec 2021, "Manchester Arena, Manchester, England" (5 bouts) and "…, UK" (7).
**Rejected** — Refusing the merge with a 409 naming the days, to be sorted by hand first: there is no way to move bouts between events. Keeping both events, two at one place on one day, which is the split the merge exists to mend.
**Why** — The sheet's import found an event by its day and venue (IMPORT.md), so a venue spelled another way gave the same night a second event; the bouts themselves were never doubled, as the import finds a bout by its day and fighters.

Source: [tasks/venues-page.md](../tasks/venues-page.md)

## D217 · 2026-12-07 · Only a day the venue kept already had is combined

**Decision** — Which of the duplicate's events join one of the kept venue's is decided against the kept venue as it stood before the merge, and an event joins the kept venue's event of that day (the first, by id, if it has two). Two of the duplicate's own events on one day both move, and stay two.
**Rejected** — Deciding as the events move, which would join the duplicate's own two events of one day to each other, a change the preview did not name and the merge was not asked for.
**Why** — The merge mends what the two spellings split; what was already two at one spelling is not its business, and the preview says exactly what POST does.

Source: [tasks/venues-page.md](../tasks/venues-page.md)

## D218 · 2026-12-07 · A venue merge needs no approval parameter

**Decision** — `POST /api/venues/:id/merge/:targetId` does the merge; GET is its preview. No `?records=` or other approval in the request.
**Rejected** — An approval in the query, as the fighter merge's `?records=add` (D31).
**Why** — D31's approval is of what a merge does to records, and a venue merge moves no record; the page shows the preview before it posts, as the fighter merge's dialog does.

Source: [tasks/venues-page.md](../tasks/venues-page.md)

## D219 · 2026-12-07 · The venue list carries each venue's nights; a venue's events come with their cards

**Decision** — `GET /api/venues` answers each venue with `nights`, its number of events; `GET /api/venues/:id` is unchanged. `GET /api/venues/:id/events` answers the events newest first, each as `GET /api/events/:id` does with its card as `GET /api/events/:id/bouts` does, in one call.
**Rejected** — A separate endpoint for the counts; a venue page that reads the events and then each event's card, one call per night.
**Why** — The venues page needs the counts for every venue at once, and the event form, the list's other reader, ignores a field it does not use; a venue's page shows every bout seen there, which Erez asked for.

Source: [tasks/venues-page.md](../tasks/venues-page.md)

## D220 · 2026-12-07 · The venue's own link is on the event card; the events list and the scorecard's crumb keep theirs to the event

**Decision** — The venue's name heading the event card opens the venue's page. The events page's rows and the scorecard's crumb, which name an event by its venue, still open the event, and carry no second link to the venue.
**Rejected** — A venue link inside each events-page row, which is one link to its event already (a link cannot hold another); splitting the scorecard's crumb (D107) into a venue link and an event link.
**Why** — There the venue's name stands for the event, and the event card is one step away, with the venue's link at its head. The box's "every page that names a venue" is left open for Erez to accept this or ask for more.

Source: [tasks/venues-page.md](../tasks/venues-page.md)

## D221 · 2026-12-07 · The venues page wears the fighters page's classes; a venue's page the event card's head

**Decision** — `/venues` is set in the fighters page's classes (`fighters-page`, `fl-*`), a country in a letter's place, with what differs under `.venues-page`; `/venues/:id` uses the event card's head (`event-page`, `ec-*`) and its own `vp-*` list of nights. A header link "Venues" sits between Fighters and TBRB.
**Rejected** — A design pass for the venues first (task 09's way), or a third set of rules copying the fighters page's.
**Why** — The page was asked for "like the fighters" page, and its rows are the same shape; one look to keep, until Erez wants a design of its own.

Source: [tasks/venues-page.md](../tasks/venues-page.md)

## D222 · 2026-12-07 · The venue merge dialog stays beside the fighter one, not shared with it

**Decision** — `front/venue-merge-form.ts` keeps its own pick, approve and done steps, written as `front/merge-form.ts`'s are, until a third kind of merge comes.
**Rejected** — One dialog for both, given the path, the finder, the row and the summary (the design reader's finding on the pages' diff).
**Why** — Sharing it means reworking the fighter merge's dialog, which Erez has checked in the browser and whose template no test covers, in a change about venues; with two kinds the shared part is small, and the third kind will show which parts truly are.

Source: [tasks/venues-page.md](../tasks/venues-page.md)

## D223 · 2026-12-08 · A country's venues by name, one a row with the city under it; Edit on the list

**Decision** — In `/venues` each country's venues are ordered by name, then city, one venue a row, the city always on the line under the name, and every row has "Edit" (the venue form) beside "Merge…", as the venue's page has. A country's name at the head of its row is set small enough that no word in it breaks. Erez, at the first look in the browser: the names were broken, "inside there's no order of the venues", and "the edit should appear next to the merge in both views".
**Rejected** — Keeping the order by city, then name (the first version's): right, but the row is read by the venue's name, so the list looked unordered, and two venues of one name in different cities sit apart. The fighters page's two columns: a venue's name runs longer than a last name, and its city fell under it on some rows and beside it on others. Breaking a country's name anywhere (`overflow-wrap: anywhere`), which split "Australia".
**Why** — The page is for finding a venue and spotting one place written two ways, and both read down the names; the same two buttons in both views mean fixing a venue needs no detour through its page.

Source: [tasks/venues-page.md](../tasks/venues-page.md)

## D224 · 2026-12-08 · A venue with no events can be deleted

**Decision** — `DELETE /api/venues/:id` deletes a venue no event is held at (204) and refuses one with events (409, "merge it into another instead"), the count and the delete in one transaction. The venues page's row and the venue's page show "Delete" on a venue with no nights only, and ask first. Erez, shown the two venues with none ("Pechanga Resort Casino, Temecula" and "WIN Entertainment Centre, Wollongong", in neither import, made in the event form by 28 Nov): "Yes, add delete for empty venues".
**Rejected** — D119's "venues are added and fixed, never deleted", which this supersedes for a venue with no events only: one with events still goes only by a merge. Saving a new venue only once its event is saved: it stops new ones but leaves these two, and changes the event form. A one-off SQL delete of the two: the next one would need another.
**Why** — The event form saves a venue as soon as its own dialog is approved, so an event cancelled or set at another venue leaves one behind, and a merge cannot remove it unless it duplicates another place, which these do not.
Supersedes: D119

Source: [tasks/venues-page.md](../tasks/venues-page.md)

## D225 · 2026-12-08 · No screen-reader checks are asked of Erez; the names page's two are dropped

**Decision** — The names page's two review lines on what a screen reader announces are closed without being heard: the live region is built as they asked and stays, and nobody checks it with VoiceOver. No review line is left for Erez to check with a screen reader. Erez, shown them: "and VoiceOver? Who, why, when, how, where...? did I ask for that? Has it even been mentioned?"
**Rejected** — Leaving them open for Erez with VoiceOver, as the 2026-11-28 review did, which he never asked for; deleting the lines, which would hide that they were never heard.
**Why** — The app has one user, scoring on a laptop while watching (CLAUDE.md); a check he would only run for the record is not one the work needs. A reviewer's accessibility finding is still answered in the code, as this one was, and checked where it can be by sight.

Source: [tasks/12-tbrb-current.md](../tasks/12-tbrb-current.md)

## D226 · 2026-12-08 · The server's checkout is `~/dev/Boxing-Clever`

**Decision** — On the Atrium server the repo is cloned to `~/dev/Boxing-Clever`, the repo's own name; `scripts/tbrb-daily.service` runs in `%h/dev/Boxing-Clever`, and SETUP's server commands (the database copy, the Atrium symlink, linking the units) name that folder. The Mac's clone stays `~/dev/Boxing-Clever-gh` (D15). This supersedes the folder in task 12's 2026-12-07 decision on the server's units (`%h/dev/Boxing-Clever-gh`); the rest of that decision stands.
**Rejected** — `~/dev/Boxing-Clever-gh` on the server too (task 12's), as Erez did not want it: the `-gh` exists only so the Mac's clone does not clash with v1's `~/dev/Boxing-Clever`; a unit that finds its checkout without naming it, which systemd has no specifier for.
**Why** — Erez's word on 2026-12-08: the repo is called Boxing-Clever, and the suffix is a local workaround, not the project's name.

Source: [tasks/14-deploy.md](../tasks/14-deploy.md)

## D227 · 2026-12-08 · CLAUDE.md's rule on v1 is about the Mac's clone, and stays as written

**Decision** — CLAUDE.md's "Never write to `~/dev/Boxing-Clever` (v1)" is left as it is: it names v1's clone on the Mac, where `docs/BOXING-CLEVER-V1.md` puts it. SETUP's line on the server says its `~/dev/Boxing-Clever` is v2, this repo, and that v1's clone is the Mac's. Before the first clone, SETUP has the server checked for an existing `~/dev/Boxing-Clever`, which is not used until its remote is this repo's.
**Rejected** — Rewording CLAUDE.md in this commit (the design reader's suggested fix), which is Erez's file of standing rules and not something a folder name needs; assuming the droplet has no v1 tree, which nothing in this repo shows.
**Why** — The design reader found that the server's checkout now has v1's name, so the rule could read as a ban on the deployed checkout, and that a v1 tree already in that folder would be mounted, and have the database copied into it, by SETUP's commands.

Source: [tasks/14-deploy.md](../tasks/14-deploy.md)

## D228 · 2026-12-08 · The server's checkout is `~/Boxing-Clever`, beside `~/Atrium`

**Decision** — On the Atrium server the repo is cloned to `~/Boxing-Clever` and Atrium is `~/Atrium`: every chamber's repo sits in the home folder there, and `dev/` is the Mac's. `scripts/tbrb-daily.service` runs in `%h/Boxing-Clever`; SETUP's server commands, its list of machines and its toolchain table, and `scripts/deploy.sh`'s comment on Atrium, name those folders. This supersedes the folder in the decision above, "The server's checkout is `~/dev/Boxing-Clever`".
**Rejected** — `~/dev/Boxing-Clever` (that decision's), which carried the Mac's layout to the server; `~/dev/Atrium` on the server, where SETUP's symlink pointed and which was the Mac's path assumed.
**Why** — Erez's word on 2026-12-08: Atrium's chambers are in the home folder on the server, and Atrium is `~/Atrium`.
Supersedes: D226

Source: [tasks/14-deploy.md](../tasks/14-deploy.md)

## D229 · 2026-12-08 · The server's check for a v1 tree is dropped; CLAUDE.md's v1 rule no longer meets the server

**Decision** — SETUP no longer has the server checked for an existing `~/dev/Boxing-Clever`, and says v1 was only ever on the Mac. With the server's checkout at `~/Boxing-Clever`, CLAUDE.md's "Never write to `~/dev/Boxing-Clever` (v1)" names no folder on the server. This supersedes the check in the decision above on CLAUDE.md's rule; leaving CLAUDE.md as written stands.
**Rejected** — Keeping the check, which guarded against a v1 tree Erez says was never on the server.
**Why** — Erez's word on 2026-12-08: v1 was never deployed anywhere but the Mac.
Supersedes: D227

Source: [tasks/14-deploy.md](../tasks/14-deploy.md)

## D230 · 2026-12-08 · SETUP makes `data/` on the server before copying the database

**Decision** — SETUP clones the repo on the server first (it never said to), then its copy of the database runs `ssh <server> mkdir Boxing-Clever/data` before the `scp`: no `-p`, so without a clone it fails rather than making the folder the clone needs empty (the design reader's finding on the first version, review below).
**Rejected** — Leaving it, as a finding already in `HEAD` (the design reader's third, this morning); running `deno task migrate` first to make the folder, which also makes an empty `boxing.db` that SETUP then forbids copying over.
**Why** — `data/` is gitignored, so a fresh clone has none and the `scp` as written fails; the lines are rewritten here anyway, and the step was in the list Erez is following.

Source: [tasks/14-deploy.md](../tasks/14-deploy.md)

## D231 · 2026-12-08 · On the server the chamber is linked into Atrium's `core/chambers/`

**Decision** — The symlink is `~/Atrium/core/chambers/boxing` and the `chambers.json` entry `"path": "/core/chambers/boxing/"`, as the server's other chambers are. The first acceptance box's "symlinked into `chambers/boxing`" is read as that folder on the server; the Context is not edited. SETUP and SPEC say so; no code changes, as nothing in this repo depends on where Atrium links it in.
**Rejected** — The top-level `chambers/` that Atrium's README and CLAUDE.md describe, and SETUP said, which is not how the server is laid out.
**Why** — Erez's word on 2026-12-08: on the server the chambers are in `~/Atrium/core/chambers/`; Atrium imports `'.' + path + 'mod.ts'` relative to `atrium.ts`, so the entry must name that folder or Atrium does not start.

Source: [tasks/14-deploy.md](../tasks/14-deploy.md)

## D232 · 2026-12-08 · On the server Atrium is a system service: the deploy restarts it with sudo

**Decision** — `scripts/deploy.sh` restarts Atrium with `sudo systemctl restart atrium` and checks it with `systemctl is-active --quiet atrium` (no `--user`; reading a system unit's state needs no root), and points at `journalctl -u atrium`. The rest of the script runs as Erez; `systemctl --user daemon-reload` stays, as the TBRB units are user units. SETUP says to run the deploy as yourself, that lingering must be checked for the timer, and that Atrium's unit must run as Erez since both write `data/boxing.db`. The test's sandbox gains a `sudo` stand-in that logs its line and runs it.
**Rejected** — The user service (the 2026-12-07 decision, from Atrium's `CLAUDE.md`), which on the server fails with "Unit atrium.service not found"; running the whole deploy with `sudo` (Erez asked), which would pull with root's key, leave root-owned files in `.git`, `data/` and `front/dist/` that the TBRB run, as Erez, cannot write, and reload root's user manager instead of Erez's; a sudoers rule for the restart, which is the server's, not this repo's.
**Why** — Erez's first deploy on 2026-12-08 stopped at the restart: Atrium runs on the server as a system service. From D210 the check five seconds after the restart stands, as does the deploy failing and saying so when Atrium is down and the `sleep` stand-in; only its two commands change. D209's stand-ins and D214's user-unit reload stand.
Supersedes: D207
Supersedes: D210

Source: [tasks/14-deploy.md](../tasks/14-deploy.md)

## D233 · 2026-12-08 · The deploy refuses root and asks for the password before it pulls

**Decision** — `scripts/deploy.sh` exits at once, saying so, when run as root (`id -u` is 0), and runs `sudo -v` before the pull, so the password is asked, and a refusal stops the deploy, before anything on the server changes. The sandbox gains an `id` stand-in and two cases: run as root, and sudo refusing.
**Rejected** — Asking only at the restart (the first version, found by the design reader), which left a refused password, or a run with no terminal, after the pull, migration and build: half deployed; the rule against running it with sudo written only in SETUP; a sudoers rule with `sudo -n`, which is the server's to set up, not this repo's.
**Why** — The design reader found both: a deploy that fails at the password after changing the server, and nothing stopping `sudo scripts/deploy.sh`, which would leave root-owned files the TBRB run cannot write.

Source: [tasks/14-deploy.md](../tasks/14-deploy.md)

## D234 · 2026-12-08 · Atrium's `User=` and lingering stay checks in SETUP

**Decision** — Whether Atrium's system unit runs as Erez, and whether lingering is on for the TBRB timer, are things SETUP says to check on the server (`systemctl show -p User atrium`, `loginctl show-user $USER -p Linger`); the deploy does not check them.
**Rejected** — The deploy refusing to restart when Atrium's `User=` is empty or root (the design reader's suggestion), which would make the script judge the server's Atrium unit, outside this repo.
**Why** — Both are set once on the server; a wrong one shows as "attempt to write a readonly database" or a timer that runs only while logged in, and SETUP says what to look at.

Source: [tasks/14-deploy.md](../tasks/14-deploy.md)

## D235 · 2026-12-08 · The database is opened by its folder's real path

**Decision** — `openDatabase` (`server/db/connection.ts`) opens the file by its real path (`Deno.realPathSync`), so a link to the file itself is resolved too; a file not made yet is opened by its folder's real path, the folder having to exist as before. `:memory:` is passed as it is. Every opener goes through it: the chamber, the migration and the scripts.
**Rejected** — `BOXING_DB` set in Atrium's environment to the real path, which puts this chamber's setting in Atrium's unit and in every Atrium process; resolving in `databasePath` only, which would leave a `BOXING_DB` given through a link, and the scripts' own paths, to fail the same way; the symlink the other way round (the checkout inside Atrium), against Atrium's D13.
**Why** — Erez's first mounted run on 2026-12-08 answered every API call with a 500: Deno's `node:sqlite` refuses a path through such a link ("unable to open database file", reproduced on the Mac with Deno 2.9.8 and a linked folder; a link in the system's part of a path, as `/var` on the Mac, is accepted, so not every symlink is refused), and Atrium imports the chamber through `~/Atrium/core/chambers/boxing`, so the default path, relative to the module, runs through the link. The migration in the deploy, run in the checkout itself, opened it fine.

Source: [tasks/14-deploy.md](../tasks/14-deploy.md)

## D236 · 2026-12-08 · A pull that changes the deploy runs the new one

**Decision** — `scripts/deploy.sh` notes `HEAD` before its pull; if the pull changed `scripts/deploy.sh`, it says so and `exec`s the new script with `--rerun`, which checks root and asks sudo again (remembered), does not pull, and runs every other step once; with `--rerun` it never hands over again. The sandbox gains a case where origin's new commit changes the script.
**Rejected** — Leaving it (the first deploy after 2026-12-08's change ran the old `--user` restart); a separate updater script run first, which is a second thing to run; `DEPLOY_RERUN=1` in the environment and a second pull (the first version, found by the design reader), which a variable already set in the shell would skip silently, and which a push between the two pulls would leave running a stale copy again; copying the script to a temp file before running it, which runs the old steps all the same.
**Why** — `sh` reads a script as it goes, from the file it opened; `git pull` replaces the file, so the rest of the run is the old copy's. Erez's deploy on 2026-12-08 pulled the sudo restart and then ran the old `systemctl --user restart`.

Source: [tasks/14-deploy.md](../tasks/14-deploy.md)

## D237 · 2026-12-08 · An error the chamber did not expect is logged before its 500

**Decision** — `createApp` takes a `log` for errors that are not a schema refusal, `console.error` by default, called before the 500 "internal error"; in Atrium that is the journal. `testApi` passes one that collects them, as `api.logged`, and takes an optional database function so a test can make one fail. Schema refusals (D30) are not logged.
**Rejected** — Logging every error, refusals included, which are the client's and answered; returning the error's message in the 500, which shows the server's paths to the browser; `console.error` called directly, which would print in every test that provokes a 500 and could not be heard by one.
**Why** — On 2026-12-08 every mounted API call was a 500 and nothing anywhere said why; the cause (the database through Atrium's link) was found only by re-running the request by hand with a replaced handler.

Source: [tasks/14-deploy.md](../tasks/14-deploy.md)
