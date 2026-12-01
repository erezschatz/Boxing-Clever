# 13 · TBRB: history tool

## Context

**Promise.** I can paste a past rankings page — from tbrb.org's archive or an
archive.org capture — give it its date, and the app files it as if it had
scraped it then. Walking the 2023–2026 gap is minutes per page, not an
evening.

**Acceptance.**
- [x] `POST /api/tbrb/snapshots` with `{date, html|url}` through the same parser
- [ ] A small page to paste/submit and see what was parsed before committing it
- [ ] Historical bouts' snapshot rank back-filled by a script from the snapshots that now exist
- [ ] Verified by Erez on at least three archive pages across the gap
- [ ] A past bout back-filled from an archived list shows each ranked side's rank on its scorecard header (closes step 12's box 4)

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
