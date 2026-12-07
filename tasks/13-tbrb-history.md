# 13 · TBRB: history tool

## Context

**Promise.** I can paste a past rankings page — from tbrb.org's archive or an
archive.org capture — give it its date, and the app files it as if it had
scraped it then. Walking the 2023–2026 gap is minutes per page, not an
evening.

**Acceptance.**
- [x] `POST /api/tbrb/snapshots` with `{date, html|url}` through the same parser
- [x] A small page to paste/submit and see what was parsed before committing it
- [x] Historical bouts' snapshot rank back-filled by a script from the snapshots that now exist
- [x] Verified by Erez on at least three archive pages across the gap
- [x] A past bout back-filled from an archived list shows each ranked side's rank on its scorecard header (closes step 12's box 4)

## Decisions

### 2026-12-01 · Two fighters the board ranks equal share the rank (supersedes D164 and D166 in part)

**Decision** — The parser accepts a tie as the board writes it: a rank the same as the one above it, and the rank after a tie its place in the list ("5, 5, 7"; "1, 1, 1"). Any other repeat or gap still throws, so "5, 5, 6" and the board's misprint of 2023-01-24 ("1 … 5, 7, 8, 9, 9, 10" at 140 lbs) stop the page. Tied names are stored in the page's order and read back in it, so the same tied list is the same list the next time. What changes is only D164's "a rank twice in one list" and D166's "the ranks must run 1, 2, 3 …"; the rest of both stands.
**Rejected** — Refusing a tie and fixing the page by hand before pasting; storing each row's place in the list instead of the printed rank, which would make one of two equals a rank lower than the board put him; accepting any non-decreasing run, which would let the misprint through.
**Why** — Erez, 2026-12-01: "Accept ties", to Claude's finding that the archive.org capture of 2023-01-24 ranks two cruiserweights fifth. The board ranks equals equal; the scorecard should say what the board said.

### 2026-12-01 · A list filed in the past goes through the daily run's rule, and a later copy of it goes

**Decision** — The history tool files each class's list through the same per-class rule as the daily run (`storeClass` in `server/tbrb/store.ts`): stored only if it differs from the class's last list before the date; a different list under that very date is replaced, and one that is then the same as the list before leaves only that one (D169). A list filed in the past can make the class's next list a copy of the one now standing from its date; that later list goes, since the change it recorded happened on the earlier date. The daily run still refuses a date before a class's latest list. All seventeen classes are filed in one transaction, or none.
**Rejected** — Storing every filed page whole, whatever it repeats, which would leave runs of identical lists and break D169's one list per change; keeping a later copy, which would date a change to the day it was first seen rather than the day it is now known by; a separate rule for the past.
**Why** — D169 makes the table one dated list per change, and the history tool fills in what happened before what is stored. The step 12 review found the same case for `--date` (a later list left redundant); the daily run answers it by refusing, the history tool by dropping the copy.

### 2026-12-01 · A page is previewed by filing it and rolling it back, and filed from the HTML the preview read

**Decision** — `POST /api/tbrb/snapshots/preview` runs the filing itself inside a transaction that is always rolled back (`rehearse` in `server/db/connection.ts`), and answers what it did: per class, the rows with the fighter each name links to, stored or the same as the list before, replaced, the later copy dropped, and how many bout ranks change. Its answer carries the page it read, `html`, and the page sends that back to `POST /api/tbrb/snapshots` to file it, so a page fetched from an address is fetched once and what is filed is what was shown.
**Rejected** — A second code path that only predicts the outcome, which could disagree with the filing; a `dry_run` flag on `POST /snapshots`; fetching the address again to file it, which costs archive.org's wait twice and could file a page other than the one shown.
**Why** — The acceptance asks to see what was parsed before committing it; a rehearsal through the same code cannot say anything the filing would not do.

### 2026-12-01 · The server fetches a page from an address as served, and an address that fails is 502

**Decision** — `{date, url}` takes an http or https address, which `server/tbrb/fetch.ts` fetches (two minutes' wait; archive.org can be slow) and hands to the parser as served. An archive.org capture is read with archive.org's toolbar and rewritten links; the address is not rewritten to the raw capture (`…id_/`). The daily script fetches through the same module. A page that does not answer 200, or no answer, is `502` with the reason; a page the parser does not read is `400` with the parser's reason, and one with no lists `400`.
**Rejected** — Rewriting archive.org addresses to their raw form, which the parser does not need: a capture as shown parses (`tests/fixtures/tbrb/archive-2024-06-14.html`); fetching in the browser, which the page cannot do across origins; `file://` addresses, which would let the API read any file on the machine.
**Why** — D167 keeps the parser apart from the fetch, and one fetch serves both. The daily run's changes with it: it now waits two minutes rather than 60 s and sends the user-agent `boxing-clever-tbrb` rather than `boxing-clever-tbrb-daily`. The longer wait costs the daily run nothing, since tbrb.org answers in a second, and one user-agent names the app to both sites.

### 2026-12-01 · The date filed is the one Erez gives, and not after today

**Decision** — The date of a filed page is the date in the request; nothing is read from the page or the capture's address on the server. A date after today is refused (`400`), since a list dated ahead would stand in front of the daily run's, which only adds the newest.
**Rejected** — Taking the archive.org capture's timestamp as the date, which is when the page was seen, not when the list was issued; reading a date from the page, which carries none in a form the board keeps to.
**Why** — The acceptance: "give it its date". The page may suggest the capture's day; the choice is Erez's.

### 2026-12-01 · The board's text archive is its own task, after step 13

**Decision** — tbrb.org's own archive, a list a month from 2012 to October 2023 written as text on one page, is not read in step 13; `tasks/tbrb-text-archive.md` holds it.
**Rejected** — A second format in step 13; leaving the years before 2023 without ranks for good.
**Why** — Erez, 2026-12-01: "Later, own task". Step 13's promise is the gap from 2023, which archive.org's captures of the page cover.


### 2026-12-01 · The history tool is a page of its own under /tbrb, and a capture's address suggests the date

**Decision** — The tool is `/tbrb/history`, "File a past list", linked from the TBRB names page's head, not from the header; the header's "TBRB" is marked on it. It takes an address by default, with pasted HTML the other choice. An archive.org address fills the date with the day the capture was taken, until Erez types one; a typed date is never overwritten, and one he empties counts as not typed. A filled-in day follows the address: another capture moves it, an address with no capture's day empties it, and choosing pasted HTML empties it, since that address is no longer sent. Changing the address, the page, the date or the choice between them drops the preview, as does "Not this one"; the form is locked while a read or a filing runs, so no answer arrives for inputs no longer there. "File these lists" is off when filing would change nothing. After a filing the form empties for the next page.
**Rejected** — A section on the names page, which is a list Erez works through and would grow a form above it; a dialog, which would hide a class-by-class preview of 180 rows in a small box; leaving the date empty for every capture, which makes him copy eight digits out of the address each time; a header link, for a tool used while the gap is walked and seldom after.
**Why** — The promise is minutes per page: paste the address, check the date it suggests, read, file. D185 leaves the date Erez's; the suggestion is shown as "the day archive.org took it" so he can tell it from one he typed.

### 2026-12-01 · Every page filed is logged, and the history page lists the filings month by month

**Decision** — A new table, `tbrb_filing` (migration 011), keeps one row per filing: the date filed under, the address it was read from (null when pasted), how many classes' lists it stored, took away from that date and dropped as later copies, the bout ranks it changed, and when. It is written in the filing's transaction; a preview, a refused page and the daily run write nothing to it. `POST /api/tbrb/snapshots` with `html` takes an optional `source`, the address, which the page sends when the preview it files was read from one; `GET /api/tbrb/filings` lists them. Under the form, `/tbrb/history` lists every month from January 2023 to this one, each with the pages filed under a date in it or "nothing filed", and a count of months walked. The three pages Erez filed before the log existed are not in it; filing them again stores nothing and logs them.
**Rejected** — Showing only the dates that hold a stored list, which needs no table: a page that repeats the list before it stores nothing and would not show, and the daily run's dates would mix in; filling the log from the stored dates before 2026-11-28 in the migration, which would guess at what was filed and miss the filings that stored nothing.
**Why** — Erez, 2026-12-01, after filing three captures: "how do I keep a track on dates I added?", then "Log of filed pages", chosen between the two Claude offered.

### 2026-12-01 · The back-fill script re-reads every bout's rank, and is a check that should find nothing

**Decision** — `scripts/tbrb-reread.ts` (`deno task tbrb-reread`) re-reads the copied rank of every classed bout's snapshotted sides from the lists stored now, through the same `rereadRanks` as each filing, in one transaction after migrating the database as the chamber does, and prints how many sides changed; `--dry-run` runs it rolled back (`rehearse`), prints how many would, and writes nothing at all: a database a migration behind is refused (`pendingMigrations` in `server/db/migrate.ts`) rather than migrated. Either way a path with no database at it is refused, not created. It does not list which bouts, and it takes no date range. Because each filing, link and merge already re-reads what it governs (D171, D175), on Erez's database it finds nothing: run on a copy, 0 changed, with 142 bouts holding a rank.
**Rejected** — A dry run that migrates first, which the first draft did, writing to the database it promised to leave alone and making one at a mistyped path; filling only the ranks that are null, which would leave a rank a later filing made wrong; a range of dates or classes, which nothing needs while the whole database re-reads in a moment; listing every changed bout, which on a database that agrees is an empty list and on one that does not is better read on the scorecards.
**Why** — The acceptance asks for historical bouts back-filled by a script. The filings do that as they go, which is why Erez saw ranks without one; the script is the way to be sure nothing was left behind, after an import or a run of filings.

## Review · 2026-12-01

The history tool's server side, read cold by a read-only subagent against the staged diff and this file, per `docs/reviewer.md`. It found the first acceptance box held by the code path (`readPage` → `parseRankings` → `fileLists` → `storeClass`). Read branch by branch, `storeClass` stores, replaces and re-reads for the daily run exactly as the old `storeChangedLists` did. The record's other claims and the decisions covering what the diff does held, as did the code rules. Its one item, as it gave it, with the fix:

### The daily run's fetch changed, and the record says it did not

**Found** — `scripts/tbrb-daily.ts` now fetches through `server/tbrb/fetch.ts`, which changed its timeout from 60 s to two minutes and its user-agent from `boxing-clever-tbrb-daily` to `boxing-clever-tbrb`; the record did not say so, and D184's **Why** implied the daily wait stayed shorter.

**Done when**

- [x] The daily run fetches the board's page → it waits as long, and sends the same user-agent, as task 13's record and D184 say it does
- [x] The history tool fetches an address → it waits two minutes, and answers `502` with the reason for a non-200 response or no answer, as now
- [x] The daily run stores a page whose classes are unchanged, changed, or changed and changed back the same day → it stores, replaces and re-reads exactly as before this change

**Not asked** — No setting or flag for the timeout or the user-agent, no second fetch module, and no change to how the daily run stores.

The fetch is kept shared; D184 and the record now say what the daily run does (two minutes, `boxing-clever-tbrb`). The code is unchanged by the fix. The text was not read again by a second reader.

## What was done

2026-12-01. The history tool on the server; the page to paste and submit, the back-fill script and Erez's verification come next. `POST /api/tbrb/snapshots/preview` and `POST /api/tbrb/snapshots` (`server/api/tbrb.ts`) take `{date, html}` or `{date, url}`, fetch an address through `server/tbrb/fetch.ts` (now the daily script's fetch too), read the page with the daily run's parser, and file it through `fileLists` / `previewFileLists` in `server/tbrb/store.ts`. Both they and the daily run's `storeChangedLists` now go through one per-class rule, `storeClass`, whose daily behaviour is unchanged (its tests pass as they were) and which, for a list filed in the past, drops the class's next list when it is now a copy (D182). The preview is the filing inside a transaction that is always rolled back (`rehearse`, `server/db/connection.ts`; D183), and answers the page it read so the page files that. A date after today, a bad body, a page the parser refuses or one with no lists is `400`; an address that does not answer 200 is `502` (D184, D185). `today()` moved from the daily script to `store.ts`. The daily run's fetch is now `fetch.ts`'s, so it waits two minutes instead of 60 s and sends `boxing-clever-tbrb` instead of `boxing-clever-tbrb-daily` (D184); how it stores is unchanged. The parser accepts ties as the board writes them, "5, 5, 7" (D181); `listTbrbSnapshot` and `latestTbrbLists` order tied names by row id, the page's order, and `nextTbrbDate` is new in `server/db/tbrb-snapshot.ts`. Two archive.org captures are saved in `tests/fixtures/tbrb/`: 2024-06-14 as archive.org shows it, toolbar and all, which parses as the live page does, and 2023-01-24, whose cruiserweight tie now passes and whose misprinted 140 lb list is refused. `tests/tbrb/parse.test.ts` covers ties and the two captures; `tests/tbrb/store.test.ts` covers filing before the latest list, a filed list that repeats the one before, a later copy dropped, a same-date list replaced or matched, the preview leaving nothing stored and filing doing what it said, the rows' links, a failed filing, and a tied list read back the same; `tests/api/tbrb.test.ts` covers preview then file of a pasted page, a past page giving a bout fought after it both ranks (and one filed after the fight giving none), an address fetched (the test's fetch answers from a table), and each refusal. SPEC's API table gives the two routes; TBRB.md gives the captures, the tie, the filing rule and the board's text archive, which is a task of its own now (`tasks/tbrb-text-archive.md`, D186). The first acceptance box is ticked. As with step 12 (D168), PLAN.md shows step 13 done from this record while four boxes are open.

Verified by `deno task test` (356 passed), `deno task check` and `deno fmt --check`; `deno lint` reports one problem, an unused `Side` in `server/rules/records.ts`, which this commit does not touch. On a copy of `data/boxing.db` in the scratchpad, through the app: the preview of `https://web.archive.org/web/20240614112236/https://tbrb.org/rankings` by address answered in 1.3 s with seventeen lists to store, 127 of 180 names linked by alias and 85 bout sides re-read, and stored nothing; filing the HTML it answered stored them and re-read 85 sides (Riakporhe 2 and Billam-Smith 1 on 2024-06-15, for one). Eight other captures from 2023 to 2026 were run through the parser: seven parse, the eighth is the misprint above. Nothing here runs in the browser, and `data/boxing.db` itself has no filed list.

Reviewed by: read-only Explore subagent, a cold read per `docs/reviewer.md` of the staged diff, 2026-12-01; its findings are the review above

## Review · 2026-12-01

The history tool's page, read cold by a read-only subagent against the staged diff and this file, per `docs/reviewer.md`. It found the second acceptance box held on the code path, the page sending what the record says and `changes()` agreeing with the server, the error answers reaching the message, and the code rules kept. Its items, as it gave them; ticked where the fix holds on the code path and, where it is logic, in `tests/front/tbrb-history.test.ts`.

### A read still in flight puts up a preview of what the form no longer says

**Found** — `front/tbrb-history-page.ts`, `read()` / `act()`: nothing in the form was disabled during a read, so a changed address, page, date or source could be followed by the earlier read's preview, filed under its own date; anything typed while filing ran was cleared by the reset after it.

**Done when**

- [x] The address, page, date or source changes while a read is in flight → no preview of the earlier inputs appears when that read answers; either the form cannot be edited during a read, or the late answer is dropped
- [x] A read answers and the inputs have not changed → its preview shows, as now
- [x] The inputs change while a preview is shown and nothing is in flight → the preview goes, as now
- [x] A filing answers → the form empties and the message says what was filed, as now, and nothing typed during the filing is lost without a sign

**Not asked** — No cancellation of the server's fetch, no change to either endpoint, no queue of reads.

### The preview's sentence and the filing's message leave out what filing removes

**Found** — `previewText` counted only `stored`, so lists of the date taken away and later copies dropped read as "the same as the list before"; `filedText` never said a list of the date went; `reread` was "would change" in one and "read again" in the other.

**Done when**

- [x] The preview has classes whose later copy would go → the preview's sentence says how many
- [x] The preview has a class whose list under this date would be removed and not replaced → the sentence says so, and does not count it as "the same as the list before"
- [x] Filing removed a list under its own date → the message says so
- [x] Filing dropped later copies → the message says how many, as now
- [x] The bout-rank count → the preview and the filing describe it the same way, as ranks changed
- [x] A page that only stores new lists → the sentence and the message read as now
- [x] A page that changes nothing → "filing it would change nothing" and filing is off, as now

**Not asked** — No new field in `FileReport`, no change to `storeClass`.

### The focus after a read is not what the code's comment says

**Found** — The comment said the message takes the focus after a read; a read that succeeded focused nothing, leaving the focus on the body after its button was disabled.

**Done when**

- [x] A read succeeds → the focus is on a stated element (the preview's heading, its sentence or "File these lists"), and the code's comment and the record say which
- [x] A read or a filing fails → the message takes the focus, as now
- [x] A filing succeeds → the message takes the focus, as now

**Not asked** — No change to the names page's focus.

### The date's suggestion outlives its address, and a cleared date is no longer protected

**Found** — `setUrl` and the source radios: an address with no capture's day emptied a suggested date, unstated; choosing pasted HTML kept the hidden address's day under its label; an emptied typed date was overwritten by the next address, unstated.

**Done when**

- [x] An archive.org address with no date typed → the date is the capture's day, labelled as the day archive.org took it, as now
- [x] A date typed, then the address changed → the typed date stays, as now
- [x] A suggested date, then an address with no capture date → the date does what D187 or the record says it does
- [x] A suggested date, then "Pasted HTML" chosen → the date and its label do what D187 or the record says
- [x] A typed date cleared, then an archive.org address → the date does what D187 or the record says

**Not asked** — No reading of a date from pasted HTML, no server-side date suggestion.

### The record leaves out parts of the page

**Found** — The record and D187 did not mention "Not this one", the source choice dropping the preview, the "archive.org can take a minute" note, or the error kept on screen while the form is edited; a one-class page that changes nothing read "All 1 lists are …", asserted as such in the test.

**Done when**

- [x] The record and SPEC's front-end line → name every way the preview is dropped: the address, the page, the date, the source and "Not this one"
- [x] A one-class page that changes nothing → its sentence reads correctly for one list

**Not asked** — No new controls.

The fixes: the inputs sit in a fieldset disabled while a read or a filing runs; `previewText` and `filedText` share one account of what was stored, taken away, dropped and left, and both say "bout ranks … change(d)"; after a read the preview's heading (`tabindex="-1"`) takes the focus; the date rule is `dateFromAddress`, pure and tested, and D187 and SPEC state it. The first focus line was left open, as only the browser shows it; Erez checked it on 2026-12-07: after a read the focus is on the preview's heading, and Tab moves on from it. The fixes were checked by the tests named and on their code paths, not read again by a second reader.

## What was done

2026-12-01. The history tool's page. `front/tbrb-history-page.ts` is `/tbrb/history` (`front/app.ts`), linked as "File a past list" from the head of the TBRB names page (`front/tbrb-page.ts`); its look is at the end of `front/style.css` under `.tbrb-history`, on top of the names page's `.tbrb-page`. It takes an address or pasted HTML and a date, which an archive.org address fills in until one is typed (`captureDate`), calls `POST /api/tbrb/snapshots/preview`, and shows a sentence for the whole (`previewText`) and a folded row per class saying what filing does to it and who holds the title (`classText`), with its rows and the fighter each name links to; "File these lists" sends the preview's own HTML and date to `POST /api/tbrb/snapshots` and says what it did (`filedText`), focusing that message as the names page does; after a read the preview's heading takes the focus. The form is locked while a read or a filing runs and "archive.org can take a minute" shows during a read of an address; changing the address, the page, the date or the choice between them, or "Not this one", drops the preview; an error stays on screen until the next read or filing. The date rule is `dateFromAddress` (D187). `front/api.ts` re-exports the wire types `FilePreview` and `FileReport`. SPEC's front-end list gives the page and TBRB.md names it. `tests/front/tbrb-history.test.ts` covers the capture's date, the date rule, each class's line, the preview's sentence, a page that would change nothing, and what filing did; the template is not tested (SPEC Testing). The second acceptance box is ticked. Verified by `deno task test` (362 passed), `deno task check`, `deno fmt --check` and `deno task build`; through the app on a copy of `data/boxing.db`, `/tbrb/history` answers the front page and `/app.js` carries the new page. The page has not been looked at in a browser; that, and filing three captures across the gap, are Erez's (the fourth and fifth boxes). The back-fill script, the third box, is next.

Reviewed by: read-only Explore subagent, a cold read per `docs/reviewer.md` of the staged diff, 2026-12-01; its findings are the review above

## Review · 2026-12-01

Erez's verification and the log of filings, read cold by a read-only subagent against the staged diff and this file, per `docs/reviewer.md`. It found the record's claims held on the code path: what is logged and when, what is not (a preview, a refused page, the daily run, a failed filing), how the address reaches the log, and the migration, SPEC and type agreeing. The ticked boxes held on what Erez reported. It noted that the ranks Erez saw were read in by each filing's re-read (D171), not by the back-fill script, and that the test of a failed filing fails before any write; the claim holds because the log's insert is the transaction's last step. The code rules held. Its items, as it gave them; ticked where the fix holds on the code path and, where it is logic, in the tests.

### The preview route also accepts `source`, and nothing records it

**Found** — `server/api/tbrb.ts`, `pageSchema`: the `html` branch's optional `source` is read for `POST /snapshots/preview` too, checked and ignored; SPEC's preview row, D188 and the record did not say so.

**Done when**

- [x] `POST /api/tbrb/snapshots/preview` with `{date, html, source}` → answers as the SPEC preview row says it does, and that row describes `source` for the preview (accepted or refused)
- [x] `POST /api/tbrb/snapshots/preview` with `{date, html}` or `{date, url}` → answers as before, and nothing is written to `tbrb_filing`
- [x] `POST /api/tbrb/snapshots` with `{date, html, source}` → filed and logged with `source`, as now
- [x] `POST /api/tbrb/snapshots` with `{date, url, source}` → `400`, as now

**Not asked** — a schema change; logging previews; a second body schema beyond what the answer above needs.

### A failed read of the filings when the page opens leaves the whole page without its data

**Found** — `front/tbrb-history-page.ts`, `load()`: the filings were a third member of one `Promise.all` with the fighters and classes, so a failed read of them lost all three without a word.

**Done when**

- [x] `/tbrb/history` opened while `GET /api/tbrb/filings` fails → the form, fighters and classes still load, and the page says the list of filings could not be read
- [x] `/tbrb/history` opened while everything answers → the form and "Filed" show as now
- [x] a filing that succeeds when the later filings read fails → the filing's message plus "could not be read again", as now

**Not asked** — retries; caching; any change to the API.

### "N of M months since January 2023" is wrong when a filing is dated before 2023

**Found** — `front/tbrb-history-page.ts`, `filed()`: a filing before 2023 opens the list at its month, but the heading still said "since January 2023" while counting the earlier months.

**Done when**

- [x] filings only from 2023 on → heading reads "<walked> of <months> months since January 2023", list starts at Jan 2023, as now
- [x] a filing dated before 2023 → the heading's words and both counts describe the same range of months the list shows
- [x] no filings → every month from Jan 2023 to this month shows "nothing filed", and the heading reads "0 of <months>"

**Not asked** — refusing dates before 2023 on the server; a schema change.

The fixes: SPEC's preview row says the preview checks `source` and does not use it; the filings are read apart, with `filingsError` shown in their place; the heading is `filedHeading`, from the list's first month ("since Jan 2023"). The fixes were checked by the tests named and on their code paths, not read again by a second reader.

## What was done

2026-12-01. Erez's verification, and the log of filings. Erez filed three archive.org captures through `/tbrb/history` on `data/boxing.db`, dated 2023-07-18, 2024-04-11 and 2025-04-04, each storing all seventeen classes, and reported: "Works like a charm, added those three, and I got Inoue as unranked in his title match and later as can be seen, champion", with a screenshot of a later Inoue scorecard reading "TBRB champion" against "TBRB #8". Those ranks were read in by the re-read every filing does (D171), not by the back-fill script, which is still to come. That checks the fourth and fifth boxes here and, as D180 had it, step 12's box for the rank on the scorecard header, ticked in `tasks/12-tbrb-current.md`. Then the log (D188): migration 011 adds `tbrb_filing`, with `server/db/tbrb-filing.ts`; `fileLists` in `server/tbrb/store.ts` takes the address and logs each filing in its transaction; `server/api/tbrb.ts` accepts `source` beside `html`, on the preview too, where it is checked as an address and otherwise not used, and answers `GET /filings`, and exports `TbrbFiling`, which `front/api.ts` re-exports. `front/tbrb-history-page.ts` remembers the address a preview was read from and sends it with the filing, reads the filings apart from the fighters and classes when the page opens, so a failed read leaves the form working and the list saying why, and again after a filing (saying so if that read fails), and lists them under "Filed" by month from January 2023, or from an earlier filing's month, under a heading counting the months filed of those shown (`filingMonths`, `filedHeading`, `monthText`, `filingText`), each with a link to its source; its look is at the end of `front/style.css`. SPEC gives the table, the route, `source` and the list; TBRB.md the log. `tests/tbrb/store.test.ts` covers a filing logged with what it did, one that stored nothing, a preview and the daily run not logged, and a failed filing not logged; `tests/api/tbrb.test.ts` the address from `url` and from `source`, a bad `source` refused on both routes, a preview with a `source` not logged, `source` beside `url` refused, and the listing's order; `tests/front/tbrb-history.test.ts` the months, the heading and each filing's line; `tests/db/migrate.test.ts` knows the table. Verified by `deno task test` (368 passed), `deno task check`, `deno fmt --check` and `deno task build`. On a copy of `data/boxing.db`, migration 011 applied, and filing the 2024-06-14 capture stored nothing (the lists of 2024-04-11 still stood) and was listed by `GET /api/tbrb/filings` with its address. `data/boxing.db` takes the migration when the chamber next starts; Erez's three filings are not in the log until filed again. The list has not been looked at in a browser. Left in this step: the back-fill script, the third box.

Reviewed by: read-only Explore subagent, a cold read per `docs/reviewer.md` of the staged diff, 2026-12-01; its findings are the review above

## Review · 2026-12-01

The back-fill script, read cold by a read-only subagent against the staged diff and this file, per `docs/reviewer.md`. It found the third acceptance box held on the code path (every bout with a class and a snapshotted side reached, contracted weights, unsaved bouts and unsnapshotted sides left), the output and exit codes as recorded, `rehearse`'s precondition kept, and the code rules held; it noted that the back-fill also empties a rank no stored list supports, which D189's rejection of filling only nulls covers. Its items, as it gave them; ticked where the fix holds in `tests/tbrb/reread-script.test.ts` and on the code path.

### The dry run migrates the database, and creates it if the path names no file

**Found** — `scripts/tbrb-reread.ts`: `openDatabase` and `migrate` ran before the dry-run branch and outside `rehearse`, so a dry run applied pending migrations for good, made and migrated a new file at a path with none, and said "nothing changed" either way.

**Done when**

- [x] `--dry-run` on a database one migration behind → no migration applied, `schema_version` unchanged after the run, and the output says nothing changed
- [x] `--dry-run` with `BOXING_DB` naming a path where no file exists → no file created, and the run exits 1 saying why
- [x] The run without `--dry-run` on a database one migration behind → migrated, then re-read and committed, as now
- [x] `--dry-run` on an up-to-date database with ranks left behind → prints how many would change, and every bout's `a_tbrb_rank`/`b_tbrb_rank` reads the same afterwards
- [x] A run whose re-read throws → exit 1, and its message is true about whether any migration was applied

**Not asked** — Changing `migrate` itself or `scripts/tbrb-daily.ts`; a new flag; a schema change.

### Nothing tested shows the run commits or the dry run rolls back

**Found** — `tests/tbrb/reread-script.test.ts` ran only on an empty in-memory database, where every run answers 0 and nothing outlives the process; swapping `rehearse` and `transaction` would have passed.

**Done when**

- [x] The script, without `--dry-run`, on a database file with a ranked side left behind → prints "N bout ranks changed" with N > 0, and the rank is stored once the process has exited
- [x] The script, with `--dry-run`, on the same database → prints "N bout ranks would change; nothing changed", and the rank is still null afterwards
- [x] Either run on a database that already agrees → prints 0, exits 0

**Not asked** — Listing which bouts changed; a date or class range (D189 rejects both).

The fixes: the dry run checks `pendingMigrations` (read-only, added to `server/db/migrate.ts`, not a change to `migrate`) and refuses rather than migrate; a path with no file is refused before opening; the failure message names any migration the run applied; the script's tests run on files made and read by `deno eval`. The dry-run line "the output says nothing changed" is met by a refusal that says "no bout rank changed" and why, exiting 1, rather than a count. A re-read that throws after a migration is not exercised by a test; its message is on the code path. The fixes were checked by the tests named, not read again by a second reader.

## What was done

2026-12-01. The back-fill script, the third box. `rereadEveryRank` in `server/tbrb/reread.ts` runs `rereadRanks` over every weight class from the first date on; `scripts/tbrb-reread.ts` runs it on `BOXING_DB` or `data/boxing.db`: after migrating the database, in a transaction; or, with `--dry-run`, rolled back, and only on a database with no migration pending (`pendingMigrations`, new in `server/db/migrate.ts`), so the dry run writes nothing (D189). A path with no database at it is refused either way rather than created. It prints how many bout ranks changed or would; any failure exits 1 saying no rank changed, and naming any migration the run had applied before it failed. `deno.json` gains the task `tbrb-reread` and checks the script. TBRB.md says what it does and why it should find nothing. `tests/api/tbrb.test.ts` stores rows with no re-read after them and checks the back-fill gives both sides their rank, leaves an unsaved bout alone, and finds nothing the second time; `tests/tbrb/reread-script.test.ts` runs the script on database files that `tests/helpers/reread-db.ts` makes and reads in a `deno eval` of their own (the test may not write): a dry run counting a rank left behind and leaving it, the run storing it, both then finding nothing; a dry run refusing a database a migration behind and leaving its versions, the run migrating it; a missing path refused with no file made; a fresh in-memory database run and refused a dry run; an unknown argument exiting 1. Verified by `deno task test` (374 passed), `deno task check` and `deno fmt --check`. Run on a copy of `data/boxing.db`: the dry run and the run each said 0 bout ranks changed, and a path with no file was refused with none made; 142 bouts there hold a rank. Every acceptance box of step 13 is now ticked.

Reviewed by: read-only Explore subagent, a cold read per `docs/reviewer.md` of the staged diff, 2026-12-01; its findings are the review above
