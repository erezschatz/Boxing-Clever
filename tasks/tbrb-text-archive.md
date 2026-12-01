# TBRB: the board's own text archive, 2012 to October 2023

## Context

Raised 2026-12-01 while starting step 13. tbrb.org's own archive
(`https://tbrb.org/rankings-archive`) keeps a list a month from 2012 to
9 October 2023, every month on one page, written as text rather than the
tables the parser reads: a date ("9 October 2023"), then per class its name
with no limit ("Jr. Middleweight", "Middleweight") and "Champion: …" or
"Championship: Open", then "1. …" to "10. …". The events in the database go
back to 1996, about three hundred of them from 2012 to 2022, so those bouts
have no TBRB standing until this archive is read. Claude asked whether step
13 should read it; Erez, 2026-12-01: "Later, own task".

**Promise.** I can file the board's monthly lists from 2012 to 2023 from its
own archive, and my bouts of those years show where each fighter stood.

**Acceptance.**
- [x] Claude: a parser for one month's block of the archive page, pure, with the class names mapped to limits and tested against a saved copy of the page
- [x] Claude: the history tool files a month from it through the same store as an archive.org capture
- [ ] Erez: filed at least three months across 2012–2023 and saw a bout of those years ranked on its scorecard

## Decisions

### 2026-12-01 · A month of the board's archive is filed one at a time, from its text, which Erez can correct

**Decision** — `server/tbrb/archive.ts` cuts tbrb.org/rankings-archive into its 133 months, each as plain text, a line per class, champion or rank (a numbered HTML list numbered as a browser shows it, from its `start`), and reads a month's text into the seventeen lists, held to the page parser's rules: the board's classes each once (D166), ranks in order (D181, D191), anything it does not understand refused with the line that stopped it (D164). A class is known by a table of the archive's names to limits, "Jr." read as "Junior", since the archive gives no limits (D163's reason for limits holds; the names are matched only to reach them). The forms the archive uses are accepted: a rank from 1, "1. Name", "1 Name", "1: Name", "1.Name"; a champion "Champion: Name" or "Champion Name"; a vacant title "Championship: Open", "Champion: Open" or "Champion: Vacant", in any case and nothing after; a name of letters with spaces, full stops, commas, apostrophes, hyphens and brackets. Anything else that starts like one is refused: "Champion:" alone, "Championship: Name", a champion named "Open …", a bare "Vacant", a rank 0. The history tool gains it as a third source: `GET /api/tbrb/archive` gives the months with why each cannot be read, or null; the page lists them, marked filed, needing correcting or giving no day, and a month chosen puts its text in an editable box and its day in the date. What is read and filed is the text in the box, `{date, text, month, edited}`, through the same store and log as a capture. The log keeps, as the filing's source, the archive's address with the month's title as its fragment, so it says which month was filed whatever day it was filed under, and the picker marks a month filed by it; and whether the text was Erez's correction (`tbrb_filing.edited`, migration 012), which is the page's word, comparing the box with the board's text, not checked by the server. A month's day is filled in as a capture's is (D187): it follows the source until Erez types one. A month is filed one at a time.
**Rejected** — Filing every readable month at once, which Claude offered and Erez declined; skipping the months that need correcting, which would leave sixteen unfiled; correcting misprints in code (a table of known typos), which would hide what the board wrote and grow with every one; accepting "*" or "↑ from 10" in a name, which are notes, not names; a parser over the archive's HTML rather than its text, which Erez could not correct.
**Why** — Erez, 2026-12-01: "One at a time" and "Edit its text", to Claude's two questions. On the page as fetched that day, 115 months read as written; of the other eighteen, two are empty and sixteen hold a misprint that correcting a line or two mends, which the board will not fix.

### 2026-12-01 · A tie may also run on, as the board's archive writes it (supersedes D181 in part)

**Decision** — After two fighters the board ranks equal, the next rank may skip ("5, 5, 7", D181) or run on ("5, 5, 6"), one or the other throughout the list, and is stored as printed: the fighter after a tie that runs on shows as the board numbered him. A list that mixes the two ("1, 2, 2, 3 … 8, 10") or has any other repeat or gap ("5, 4, 7") still throws. The rule is `checkRanks` in `server/tbrb/parse.ts`, shared by the page parser and the archive's. What changes is only D181's "any other repeat or gap throws" for ties that run on; D181's skipping ties and its storing in page order stand.
**Rejected** — Refusing ties that run on, leaving three archive months to renumber by hand; renumbering them to skip, which would store ranks the board did not print; accepting any run that never falls, which would let a mixed or misprinted list through.
**Why** — Erez, 2026-12-01: "Accept as printed", to Claude's finding that the archive writes ties both ways and that eleven months were refused for that alone. The reviewer then found that eight of those eleven were the parser's own error, numbered lists read from 1 when the board started them later; with that fixed, three months write a tie that runs on (Bantamweight in May and April 2023, Heavyweight in June 2019), and the rule stands for them.

## Review · 2026-12-01

The text archive, read cold by a read-only subagent against the staged diff and this file, per `docs/reviewer.md`. It found the second box held on the code path (a month filed through `fileLists` and logged; `fileBody` sending exactly what was previewed for all three sources), the split moving code word for word, the tie rule's effect on the live parser stated by D191, and the code rules kept but for the page's length. Its items, as it gave them; ticked where the fix holds in the tests named in the record and on the code path.

### A numbered list's `start` is ignored, so some months read as ties the board never wrote

**Found** — `server/tbrb/archive.ts` `monthText` numbered every `<ol>` from 1; the board writes "1 Errol Spence Jr." then `<ol start="2">`, so 9 January 2023, 12 December 2022 and 14 November 2022 read welterweight 1, 1, 2 … 9 and D191 let it through; 11 April 2022 was refused for a `start="5"`; the test asserted the wrong ranks, and the copy's filing of December 2022 carried them.

**Done when**

- [x] 9 January 2023, 12 December 2022, 14 November 2022 read → Welterweight ranks 1 Spence, 2 Crawford, 3 Ugas … 10, with no tie
- [x] 10 October 2022, with only its "Middleweight Champion" line corrected → Welterweight reads 1 … 10, no tie
- [x] 11 April 2022 read → Junior Flyweight 1 … 10 and Welterweight 1 … 10; if it is still refused, the reason is a line the board wrote
- [x] an `<ol>` with no `start` → numbered from 1, as now
- [x] 8 May 2023, 10 April 2023 Bantamweight and 11 June 2019 Heavyweight → still 1 … 5, 5, 6 … 9, as printed
- [x] `GET /api/tbrb/archive` on the saved page → the count of readable months and the list of refusals match what the board printed, and the record's "114" and "seventeen misprints" agree with that

**Not asked** — a renumbering of the archive's text ranks; any change to `checkRanks`.

### Champion lines accept text the decision says is refused

**Found** — `parseArchiveMonth`: "Champion: Open Saul Alvarez", "Champion:" and "Champion" read as vacant, "Championship: Name" stored a champion, "0. Name" stored a champion, and a bare "Vacant", listed in D190, was refused.

**Done when**

- [x] "Championship: Open", "Champion: Open", "Champion: Vacant", in any case → vacant, no champion stored
- [x] "Champion: Name", "Champion Name" → champion stored
- [x] "Champion: Open Saul Alvarez", "Champion:", "Champion", "Championship: Name", "0. Name" → refused with the line
- [x] a bare "Vacant" → either read as vacant, or refused with D190's wording made to match the code
- [x] all 133 months of the saved page → read or refused exactly as now, apart from the `start` finding above

**Not asked** — new champion forms beyond D190's list.

### A month's filled-in day sticks when the source changes

**Found** — `front/tbrb-history-page.ts` `setSource`/`chooseMonth`: a month's day was kept as if typed, so a capture chosen after it, or pasted HTML, was filed under the month's day.

**Done when**

- [x] month chosen, then switch to address and enter a capture → date is the capture's day
- [x] month chosen, then switch to address with no capture day → date empty
- [x] month chosen, then switch to pasted HTML → date empty
- [x] a date Erez typed, then a source switch → date kept, as now
- [x] address with a capture day, then switch to archive and choose a month → the month's day, as now

**Not asked** — a new state field beyond what the fix needs; a change to D187.

### "Filed" in the picker misses a month filed under another day

**Found** — `front/tbrb-archive.ts` `archiveFiled` matched an archive filing by day: "March" could never be marked, a month filed under a corrected day was not, any archive filing on a day marked whatever month it was, and a corrected month stayed "needs correcting".

**Done when**

- [x] "March" filed under a typed day → labelled filed and counted in the summary
- [x] a refused month filed corrected → labelled filed, not counted as still needing correction
- [x] a month filed under its own day → filed, as now
- [x] a capture filed on a month's day → that month not filed, as now

**Not asked** — a schema change to record which month a filing came from, unless a decision records it first.

### The record and the code disagree in small places

**Found** — The page was still 406 lines; "numbered as it shows" and bare "Vacant" did not match the code; the record did not say that `monthText` keeps a line with an entity the parser refuses or that `edited` is the page's claim; `ARCHIVE_URL` was written twice, on the server and in the page.

**Done when**

- [x] the next `## What was done` → it states these as the code does them, or the code matches the record
- [x] `front/tbrb-history-page.ts` → within ~400 lines, or the record says why not

**Not asked** — editing the existing record, which is append-only.

The fixes: `monthText` numbers from `start`; a champion line is a name or a vacancy and nothing half-way, and a rank starts at 1; the date rules are `front/tbrb-dates.ts`, a month's day filled in and following the source; a month's filing is logged with `archiveSource(title)`, the archive's address with the title as fragment, which `GET /archive` gives each month and the picker matches, so the page no longer writes the archive's address itself (no schema change; D190 says so). D190 and D191 were written in this change, so they were corrected in place: D191's eleven months are three. The record below, also of this change, was corrected likewise. The fixes were checked by the tests named, not read again by a second reader.

## What was done

2026-12-01. The board's text archive, parsed and filed through the history tool. `server/tbrb/archive.ts` (pure): `splitArchive` cuts the page into months with their titles, days (`archiveDate`; "March" gives none) and text (`monthText`, which numbers a numbered list from its `start`, and keeps a line whose entity the page parser would refuse as written, so it is refused where Erez can see it), `archiveSource` gives the address a month's filing is logged with, and `parseArchiveMonth` reads a month's text into lists, refusing with the line that stopped it (D190). `server/tbrb/parse.ts` now exports `checkBoardClasses`, `checkRanks` and `clean` for it, and `checkRanks` accepts a tie that runs on (D191). `server/api/tbrb.ts` answers `GET /archive` (502 if tbrb.org does not answer) with each month's `source`, and takes `{date, text, month, edited}` on both snapshot routes, logged with that source and `edited`, which the server takes as the page's word and the preview takes and does not use; the preview's `html` is null for a month's text. `fileLists` now takes `{source, edited}`. Migration 012 adds `tbrb_filing.edited`, with `server/db/tbrb-filing.ts`. The page `front/tbrb-history-page.ts` gains the third source: the month picker, the reason a month cannot be read, the editable text, and the month's day, filled in as a capture's is, following the source until Erez types one; it now keeps, from each read, the body that filing sends (`fileBody`), so a capture, a pasted page and a month are filed as they were read. Past the ~400-line budget, the page was split, to 384 lines: the preview's sentences are `front/tbrb-preview.ts`, the list of filings `front/tbrb-filings.ts` (which now marks a corrected month), the archive picker's labels `front/tbrb-archive.ts` (a month is filed when a filing carries its source), the date rules `front/tbrb-dates.ts` (`captureDate`, `dateFromAddress`, `dateOnSwitch`; the page's `dateFromUrl` is now `dateFilled`); `front/api.ts` re-exports `ArchiveMonthView`; the look is at the end of `front/style.css`. SPEC gives the column, the route, the body and the page; TBRB.md the archive. `tests/fixtures/tbrb/rankings-archive-2026-12-01.html` is the page as fetched that day. `tests/tbrb/archive.test.ts` covers the 133 months and their days, a month read by limit, numbered lists read from their `start` (welterweight 1 Spence, 2 Crawford, 3 Ugas in three months; a list starting at 5), the three ties that run on, 115 months readable as written, each kind of misprint refused and one read once corrected, the forms of rank and champion, and the refusals, half-written champion lines, a bare "Vacant" and a rank 0 among them; `tests/tbrb/parse.test.ts` ties that run on and lists that mix; `tests/tbrb/store.test.ts` the `edited` mark; `tests/api/tbrb.test.ts` the archive's months and their sources, a 502, a month previewed and filed, a misprinted month refused then filed corrected and logged so, and a text body without its month, or with a source, refused; `tests/front/tbrb-history.test.ts` the picker's labels and summary (a capture on a month's day not that month, a corrected month and "March" filed), the date on a change of source, and a corrected filing's line, its imports moved to the split modules. Verified by `deno task test` (387 passed), `deno task check`, `deno fmt --check` and `deno task build`. On a copy of `data/boxing.db`: migration 012 applied; `GET /api/tbrb/archive` from the live site gave 133 months, 115 readable; filing 12 December 2022 stored 17 lists, welterweight 1 Spence, 2 Crawford, 3 Ugas, and changed 22 bout ranks, and 11 February 2020 with "eavyweight" corrected stored 17 and changed 48, logged as corrected. The page has not been looked at in a browser, and `data/boxing.db` itself has had nothing filed from the archive; the last box is Erez's.

Reviewed by: read-only Explore subagent, a cold read per `docs/reviewer.md` of the staged diff, 2026-12-01; its findings are the review above
