# "Filed" shows the days lists were stored, not only the pages filed

## Context

Raised by Erez on 2026-12-02, looking at the history tool's "Filed" list (D188): "It says that november and december 2026 are not in, deceber I can see, but november?" The daily run stored all seventeen lists on 2026-11-28 and three on 2026-12-01. But "Filed" lists only the pages filed through the history tool, so November read "nothing filed" while its rankings were there. Claude offered to show those days too; Erez: "Yes, show them".

**Promise.** The history tool's list of months shows every month that holds rankings, however they got there, so a month reads empty only when it is.

**Acceptance.**
- [x] Claude: a month whose lists the daily run stored shows those days and how many classes each, apart from the pages filed through the tool, and the heading counts it as covered
- [ ] Erez: November 2026 shows its lists of 28 November on `/tbrb/history`

## Decisions

### 2026-12-02 · "Filed" shows every day a list was stored, beside the filings, from the lists themselves (supersedes D188 in part)

**Decision** — `GET /api/tbrb/dates` answers every day a list was stored and how many classes it holds (`listStoredDays`, read from `tbrb_snapshot`). Under each month, "Filed" shows the pages filed and then the days lists were stored with no page filed under that day, each as "N lists stored, not through this page". A month with either counts as holding lists, and the heading counts those ("3 of 48 months since Jan 2023"). A day with a filing shows the filing alone, even where that filing stored fewer classes than the day holds, or none. A stored day before 2023, like a filing, opens the list at its month. Nothing says where a stored day came from: it is the daily run's, or a page filed before the log began on 2026-12-01, as Erez's three filings of that day were.
This reverses one reason D188 gave: it rejected showing the stored days because the daily run's would mix in with the filings. They now show, apart from the filings and named as not through the page, since the list is read for which months hold rankings. The rest of D188, the log and what it records, stands.
**Rejected** — Logging the daily run in `tbrb_filing`, which D188 kept out because the log is of what Erez filed, and which would still leave the days stored before; inferring "daily run" from the date (on or after 2026-11-28), which would name Erez's own filings of those days wrongly once he files there; leaving "Filed" as it was, which said November held nothing.
**Why** — Erez, 2026-12-02: "It says that november and december 2026 are not in … but november?", then "Yes, show them". The list's point is which months hold rankings; the lists stored are the answer to that, whoever stored them.

## Review · 2026-12-02

Read cold by a read-only subagent against the staged diff and this file, per `docs/reviewer.md`. It found Claude's box held on the code path (`listStoredDays` → `GET /dates` → `readFiled` → `filingMonths`, `covered`, `filedHeading`), the record matching the diff and the database's stored days and empty log as recorded, and the tests passing. Its items, as it gave them; ticked where the fix holds in the tests and on the code path.

### A stored month before January 2023 with no filing is dropped

**Found** — `front/tbrb-filings.ts` `filingMonths`: only filings could open the list before 2023, so a stored day then with no filing had no month, unshown and uncounted.

**Done when**

- [x] A stored day before 2023 with no filing → its month opens the list, shows the day as "N lists stored, not through this page", and the heading counts it and starts at that month. Alternatively, the task file records that such days are deliberately not shown.
- [x] A filing dated before 2023 → still opens the list at its month, as now.
- [x] No stored day or filing before 2023 → the list still starts at Jan 2023.

**Not asked** — a schema change, a new endpoint, or a change to `GET /api/tbrb/dates`.

### The new decision mixes in what D188 rejected, without saying it supersedes D188

**Found** — The entry above reversed D188's reason for not showing stored days ("the daily run's dates would mix in") without naming it.

**Done when**

- [x] docs/DECISIONS.md, compiled from the task file → the new entry names the D188 reasoning it reverses, either with an explicit sentence or with `Supersedes: D188` if it is judged to replace it.
- [x] Everything else in D188 (the log, and what it records) → unchanged.

**Not asked** — any change to the log or the code.

### A failed read of the stored days is reported as a failed read of the filings

**Found** — `filedList` and `file()` named "the list of filings" when it was the days' read that failed.

**Done when**

- [x] `/tbrb/dates` fails when the page opens → "Filed" says the list could not be read, without naming only the filings, and the form still works.
- [x] `/tbrb/filings` fails when the page opens → same as now.
- [x] Either read fails after a filing → the message gives what was filed and says the list could not be read again.

**Not asked** — separate error states for the two reads, or retries.

### tests/api/tbrb.test.ts grows further past ~400 lines

**Found** — The file was 574 lines with this change's test.

**Done when**

- [x] tests/api/tbrb.test.ts → split near ~400 lines, or the task file records why it is not.
- [x] Every existing test in it → still runs and passes after any split.

**Not asked** — changing any test's behaviour.

The fixes: stored days, like filings, open the list before 2023; the decision's title says it supersedes D188 in part and a sentence names the reason reversed, the rest of D188 standing, with no `Supersedes:` line since D188 is not replaced whole; both messages say "the list of months filed and stored"; the history tool's API tests are their own file. The reviewer's further note, that a filing hides the day's stored line even where it stored fewer classes, is now said in the decision. The fixes were checked by the tests named, not read again by a second reader.

## What was done

2026-12-02. `server/db/tbrb-snapshot.ts` gains `listStoredDays`, and `server/api/tbrb.ts` answers `GET /dates` with it and exports `StoredDay`, which `front/api.ts` re-exports. `front/tbrb-filings.ts`: `filingMonths` takes the stored days and gives each month the days with no filing under them, a stored day before 2023 opening the list at its month as a filing does; `covered` says whether a month holds lists; `filedHeading` counts those; `storedText` is a stored day's line; the list shows the stored days under the filings. `front/tbrb-history-page.ts` reads the filings and the days together (`readFiled`), when the page opens and after a filing; if either cannot be read, "Filed" says the list of months filed and stored could not be, and the form still works. SPEC gives the route and the list; TBRB.md the list. `tests/front/tbrb-history.test.ts` covers a month with a stored day and none, a day with a filing showing the filing alone, the heading's count, a stored day's line and a stored day before 2023, with the earlier calls given no stored days. The history tool's API tests, past the ~400-line budget at 574 lines, moved unchanged from `tests/api/tbrb.test.ts` (now 245 lines, task 12's routes) to `tests/api/tbrb-history.test.ts`, which adds the route's answer after two daily runs and a filing; the two files hold the 18 tests there were and the new one. Verified by `deno task test` (389 passed, the same before and after the split), `deno task check`, `deno fmt --check` and `deno task build`. On a copy of `data/boxing.db`, `GET /api/tbrb/dates` gave 2023-07-18, 2024-04-11, 2025-04-04 and 2026-11-28 with 17 classes each, and 2026-12-01 with 3, and the log of filings was empty: all five show as stored, not through the page, November among them. Not looked at in a browser; the second box is Erez's.

Reviewed by: read-only Explore subagent, a cold read per `docs/reviewer.md` of the staged diff, 2026-12-02; its findings are the review above
