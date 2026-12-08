# A venues page: every night I scored at each place, and one name for each

## Context

Erez, 2026-12-05, while dating the sheet's first 240 bouts
([sheet-undated-bouts](sheet-undated-bouts.md)). The import into a copy
made new venues that differ from ones already here only in spelling
("Wembley Arena, London, UK" beside "Wembley Arena, London, England";
"Alamodome, San Antonio, Texas" beside "…, TX"; "Manchester Arena" three
ways), because the import matches a venue only on all four parts (D117),
and the app has no way to merge two venues. Asked to align the sheet's
cells first: "I think the only way to really fix this and all the
UK/Englands etc is to do a normalization after we import everything rather
than this, because, as you said, there's a lot of mishmashes already. So
just import it as-is and add a task to add a venues page like the fighters
(which I would like anyway) so I could both see what events in what venue
did I score AND normalize those."

Before the sheet's run the database holds 178 venues in 24 countries,
"UK" (22) and "England" (8) among them.

**Promise.** I can look up a venue and see every night I scored there, and
when one place is written two ways I can make it one.

**Acceptance.**
- [x] Claude: a venues page lists every venue with its city, region, country and the number of nights scored there, found by any part of it, as the fighters page finds a fighter (test)
- [x] Claude: a venue's page lists its events, newest first, each opening its event, and the venue can be fixed there with the venue form (test)
- [x] Claude: two venues are merged into one: the duplicate's events move to the one kept, the duplicate is gone, and an event of each on the same day is refused or settled as a decision of this task says (tests of what the requests leave in the database)
- [x] Claude: every page that names a venue links to its venue's page (test) — not by a test: the one link, the event card's heading to `/venues/:id`, is a template (SPEC Testing leaves those to the browser), and the places that keep their link to the event are as the decision below says; ticked on that decision and its code path, which Erez accepted, 2026-12-08: "The three things you stated are good"
- [x] Claude: a venue no event is held at is deleted from the venues page or its own page, after a question; one with events is refused and stays (tests of what the requests leave in the database)
- [x] `deno task test` and `deno task check` run green by Claude
- [x] Erez: after the sheet's import, the venues that are one place written two ways (UK and England, TX and Texas, the MGM Grand's names) merged from the page, and their nights all under the one kept *(2026-12-08: Erez, merging them from the page: "I'm merging, tick the box")*

## Decisions

### 2026-12-05 · Venues written two ways are made one in the app, after the imports, not in the sheet before them

**Decision** — The sheet is imported with its venues as written. A venue written two ways, by the sheet or by v1, is made one afterwards on a venues page that merges two venues, as the fighters page's merge does for fighters. Erez: "do a normalization after we import everything rather than this".
**Rejected** — Changing the sheet's cells to the spellings already in the database before the import: it fixes only the new venues, while v1's already disagree among themselves (UK and England, three MGM Grands). Matching venues loosely in the import (ignoring region or country, or treating UK and England as one): a guess, where D117 matches on all four parts.
**Why** — The duplicates are mostly v1's and already here, so they need a merge in the app whatever the import does; with one, the sheet's spellings are fixed the same way, once, by Erez, who knows which name is right.

### 2026-12-07 · A merge makes the same night at both venues one event

**Decision** — When the duplicate has an event on a day the venue kept already has one, it is one night written two ways: the duplicate's bouts join the kept event's card after its own bouts, in their order, and the duplicate's event is deleted. The merge's preview lists those days. Erez chose it, asked with the real case in front of him: 18 Dec 2021, "Manchester Arena, Manchester, England" (5 bouts) and "…, UK" (7).
**Rejected** — Refusing the merge with a 409 naming the days, to be sorted by hand first: there is no way to move bouts between events. Keeping both events, two at one place on one day, which is the split the merge exists to mend.
**Why** — The sheet's import found an event by its day and venue (IMPORT.md), so a venue spelled another way gave the same night a second event; the bouts themselves were never doubled, as the import finds a bout by its day and fighters.

### 2026-12-07 · Only a day the venue kept already had is combined

**Decision** — Which of the duplicate's events join one of the kept venue's is decided against the kept venue as it stood before the merge, and an event joins the kept venue's event of that day (the first, by id, if it has two). Two of the duplicate's own events on one day both move, and stay two.
**Rejected** — Deciding as the events move, which would join the duplicate's own two events of one day to each other, a change the preview did not name and the merge was not asked for.
**Why** — The merge mends what the two spellings split; what was already two at one spelling is not its business, and the preview says exactly what POST does.

### 2026-12-07 · A venue merge needs no approval parameter

**Decision** — `POST /api/venues/:id/merge/:targetId` does the merge; GET is its preview. No `?records=` or other approval in the request.
**Rejected** — An approval in the query, as the fighter merge's `?records=add` (D31).
**Why** — D31's approval is of what a merge does to records, and a venue merge moves no record; the page shows the preview before it posts, as the fighter merge's dialog does.

### 2026-12-07 · The venue list carries each venue's nights; a venue's events come with their cards

**Decision** — `GET /api/venues` answers each venue with `nights`, its number of events; `GET /api/venues/:id` is unchanged. `GET /api/venues/:id/events` answers the events newest first, each as `GET /api/events/:id` does with its card as `GET /api/events/:id/bouts` does, in one call.
**Rejected** — A separate endpoint for the counts; a venue page that reads the events and then each event's card, one call per night.
**Why** — The venues page needs the counts for every venue at once, and the event form, the list's other reader, ignores a field it does not use; a venue's page shows every bout seen there, which Erez asked for.

### 2026-12-07 · The venue's own link is on the event card; the events list and the scorecard's crumb keep theirs to the event

**Decision** — The venue's name heading the event card opens the venue's page. The events page's rows and the scorecard's crumb, which name an event by its venue, still open the event, and carry no second link to the venue.
**Rejected** — A venue link inside each events-page row, which is one link to its event already (a link cannot hold another); splitting the scorecard's crumb (D107) into a venue link and an event link.
**Why** — There the venue's name stands for the event, and the event card is one step away, with the venue's link at its head. The box's "every page that names a venue" is left open for Erez to accept this or ask for more.

### 2026-12-07 · The venues page wears the fighters page's classes; a venue's page the event card's head

**Decision** — `/venues` is set in the fighters page's classes (`fighters-page`, `fl-*`), a country in a letter's place, with what differs under `.venues-page`; `/venues/:id` uses the event card's head (`event-page`, `ec-*`) and its own `vp-*` list of nights. A header link "Venues" sits between Fighters and TBRB.
**Rejected** — A design pass for the venues first (task 09's way), or a third set of rules copying the fighters page's.
**Why** — The page was asked for "like the fighters" page, and its rows are the same shape; one look to keep, until Erez wants a design of its own.

### 2026-12-07 · The venue merge dialog stays beside the fighter one, not shared with it

**Decision** — `front/venue-merge-form.ts` keeps its own pick, approve and done steps, written as `front/merge-form.ts`'s are, until a third kind of merge comes.
**Rejected** — One dialog for both, given the path, the finder, the row and the summary (the design reader's finding on the pages' diff).
**Why** — Sharing it means reworking the fighter merge's dialog, which Erez has checked in the browser and whose template no test covers, in a change about venues; with two kinds the shared part is small, and the third kind will show which parts truly are.

### 2026-12-08 · A country's venues by name, one a row with the city under it; Edit on the list

**Decision** — In `/venues` each country's venues are ordered by name, then city, one venue a row, the city always on the line under the name, and every row has "Edit" (the venue form) beside "Merge…", as the venue's page has. A country's name at the head of its row is set small enough that no word in it breaks. Erez, at the first look in the browser: the names were broken, "inside there's no order of the venues", and "the edit should appear next to the merge in both views".
**Rejected** — Keeping the order by city, then name (the first version's): right, but the row is read by the venue's name, so the list looked unordered, and two venues of one name in different cities sit apart. The fighters page's two columns: a venue's name runs longer than a last name, and its city fell under it on some rows and beside it on others. Breaking a country's name anywhere (`overflow-wrap: anywhere`), which split "Australia".
**Why** — The page is for finding a venue and spotting one place written two ways, and both read down the names; the same two buttons in both views mean fixing a venue needs no detour through its page.

### 2026-12-08 · A venue with no events can be deleted

**Decision** — `DELETE /api/venues/:id` deletes a venue no event is held at (204) and refuses one with events (409, "merge it into another instead"), the count and the delete in one transaction. The venues page's row and the venue's page show "Delete" on a venue with no nights only, and ask first. Erez, shown the two venues with none ("Pechanga Resort Casino, Temecula" and "WIN Entertainment Centre, Wollongong", in neither import, made in the event form by 28 Nov): "Yes, add delete for empty venues".
**Rejected** — D119's "venues are added and fixed, never deleted", which this supersedes for a venue with no events only: one with events still goes only by a merge. Saving a new venue only once its event is saved: it stops new ones but leaves these two, and changes the event form. A one-off SQL delete of the two: the next one would need another.
**Why** — The event form saves a venue as soon as its own dialog is approved, so an event cancelled or set at another venue leaves one behind, and a merge cannot remove it unless it duplicates another place, which these do not.
Supersedes: D119

## Review · 2026-12-07

By the cold reader and the design reader, on the staged diff of the API before its first commit.

### The merge decides its moves before its transaction begins

**Found** — `server/api/venues.ts`: POST read the venues and the duplicate's events, and looked up the kept venue's nights, before `transaction` began; another process writing between (an import) could add an event the merge did not move, failing the venue's delete with a 500, or one on the kept venue that it did not combine into.

**Done when**

- [x] Another connection adds an event at the duplicate after the preview was read → it moves, or combines, with the rest, and the duplicate is deleted; no 500 (the plan is read inside the transaction, whose BEGIN IMMEDIATE holds the write lock, D215)
- [x] Another connection adds an event at the kept venue on one of the duplicate's days → the duplicate's event of that day combines into it
- [x] A merge with no write between → the database and the answer exactly as before; every test in `tests/api/venues-page.test.ts` passes unchanged
- [x] GET the preview → unchanged, nothing written
- [x] 400 into itself and 404 for either missing → unchanged, nothing written

**Not asked** — No approval or preview token in the request, no refusal because the database changed since the preview, no change to `transaction`.

### A venue's event cards are a second copy of GET /api/events/:id/bouts

**Found** — `server/api/venues.ts` built each event's card with the same expression as `GET /api/events/:id/bouts`, which SPEC says it must equal; nothing tied the two.

**Done when**

- [x] A change to what an event's card answers is made in one place → both answer it (`eventCard` in `server/api/events.ts`, which both call)
- [x] `GET /api/events/:id/bouts` → answers exactly as before
- [x] `GET /api/venues/:id/events` → still `GET /api/events/:id` plus `bouts` equal to `GET /api/events/:id/bouts`

**Not asked** — No new module; no change to the response shapes.

### listEventsAtVenue copies listEvents with one filter

**Found** — `server/db/event.ts`: `listEventsAtVenue` was `listEvents` with a `WHERE`, its order written twice.

**Done when**

- [x] The events page's order changes → both lists follow it, after one edit to one SQL string (`listEvents(db, venueId?)`)
- [x] `GET /api/events` → every event, newest first, as before
- [x] `GET /api/venues/:id/events` → only that venue's events, in the same order

**Not asked** — No query builder; `findEvent` unchanged.

## What was done

2026-12-07. The venues page's API; the pages are the next commit. `server/api/venues.ts`: `GET /api/venues` answers each venue with `nights`; `GET /api/venues/:id/events` the venue's events, newest first, each with its card; `GET`/`POST /api/venues/:id/merge/:targetId` the merge's preview and the merge, decided and done in one transaction (the decisions above). `server/db/venue.ts` gains `listVenuesWithNights` and `deleteVenue`, and loses `listVenues`, which nothing else read; `server/db/event.ts`'s `listEvents` takes an optional venue; `server/api/events.ts` exports `eventCard`, an event's card, which `GET /api/events/:id/bouts` and the venue's events both answer; `server/db/bout.ts` gains `moveCard`, which puts one event's bouts on another's card after its last. `docs/SPEC.md`'s API table says all of it. `tests/api/venues-page.test.ts`: the nights in the list, a venue's events and cards and its 404, a merge that moves events and deletes the duplicate, the same night at both becoming one event with the duplicate's card after the kept one's (a finalised bout moving with its records unchanged), two of the duplicate's events on one day moving and staying two, and the 400 and 404s changing nothing. The merge's box is ticked: those tests read what the requests left in the database. The review above was answered in this commit; a write from another process during a merge is not tested, as the tests run in one process, and its two lines hold by the code path. Verified by `deno task test` (414 passed, 0 failed), `deno task check` and `deno lint server front scripts tests` clean.

Reviewed by: a read-only Plan subagent carrying out `docs/reviewer.md`, and a read-only Plan subagent carrying out the Unities design reader's brief; their findings are the review above.

## Review · 2026-12-07 (the pages)

By the cold reader and the design reader, on the staged diff of the pages before its commit. The design reader's finding that the venue merge dialog copies the fighter one is answered by the decision above, not by a change.

### A venue that is gone shows the router's error, not "no such venue"

**Found** — `front/venue-page.ts`: `load()` asked for the venue's events beside the list, and for a venue not there that answered 404 before the page could see it was missing, so the router showed "Could not load this page" and "There is no such venue" was never reached.

**Done when**

- [x] `/venues/:id` for a venue merged away → "There is no such venue." with its link to `/venues` (the list is read first, the events only for a venue in it)
- [x] An id that never existed, or `/venues/abc` → the same
- [x] An existing venue, with events or with none → as before: its head, "Edit venue", "Merge…", its nights or "No events here."
- [x] Any other failure of the requests → still the router's "Could not load this page"
- [x] After a merge from the venue's page → the venue kept's page

**Not asked** — No change to the API's 404s, `api()` or the router; no redirect to the venue kept.

### Closing the done step with Escape leaves the venue page on the deleted venue

**Found** — `front/venue-page.ts`: `merge()` went to the venue kept's page only when the dialog answered; Escape on the done step answers nothing, so the page kept showing the venue just deleted.

**Done when**

- [x] Merge, then Close → the venue kept's page, as before
- [x] Merge, then Escape on the done step → the page is read again and says there is no such venue
- [x] Cancel or Escape before approving → the same venue's page, read again, unchanged
- [x] A merge from `/venues` closed with Escape → the list read again, as before

**Not asked** — No change to how `DialogForm` treats Escape.

### Four more "n thing(s)" counters beside fighterCount

**Found** — `front/format.ts` and `front/venue-merge-form.ts`: `nightCount`, `venueCount` and the merge lines' events and bouts each wrote the same "1 x / n xs" as `fighterCount`.

**Done when**

- [x] A new counted noun → a call to `countOf(n, noun, plural?)`, which `nightCount`, `venueCount`, `fighterCount` and the merge lines now are
- [x] `nightCount`, `venueCount`, `fighterCount` and the merge lines → the same text as before; the tests in `tests/front/venues.test.ts` pass unchanged

**Not asked** — The inline counters already in the events page, the TBRB page, the fighter merge and `watchedSince` are left; no pluralisation dependency.

### VenuesPage.toggle and country() copy FightersPage.toggle and letter()

**Found** — `front/venues-page.ts`'s toggle and folding country were the fighters page's toggle and letter with another count.

**Done when**

- [x] A third page filed under folding headings → it calls `foldingGroup` and `toggled` (`front/fold.ts`) with its key, count and list
- [x] `/fighters` and `/venues` → folding, `aria-expanded` and the visible "fold"/"open" as before; both now render through `foldingGroup`, the same markup

**Not asked** — No list-page base class; the two pages' rows stay their own.

## What was done

2026-12-07. The venues pages. `front/venues-page.ts` is `/venues`, linked as "Venues" in the header (`front/index.html`, `front/app.ts`): every venue with its nights, filed by country (`byCountry`), each country folded at first, and a search that shows every match (`findVenues`, now generic over the venues it is given, with no limit here); each row opens the venue's page and has "Merge…". `front/venue-page.ts` is `/venues/:id`: the venue as the event card heads it, "Edit venue" (the venue form), "Merge…" (after a merge, the venue kept's page), and its nights newest first, each date opening its event and each bout its scorecard, with how it ended or "Not scored". `front/venue-merge-form.ts` is the merge dialog: pick the venue to keep, read what moves and which nights become one (`mergeLines`), approve, read what was done. The event card's heading opens the venue's page (`front/event-page.ts`; the decision above on the other places a venue is named). `front/api.ts` gives the wire types `VenueWithNights`, `VenueMergePreview` and `VenueEvent`; `front/format.ts` `countOf`, which `nightCount`, `venueCount` and `fighterCount` now call; `front/fold.ts` the folding heading, `foldingGroup` and `toggled`, which the fighters page's letters now use too; the look is at the end of `front/style.css`, and `.visually-hidden` now applies on `.fighters-page` (decision above). A venue not there, or merged away, reads "There is no such venue", and a merge closed with Escape reads the page again. SPEC's Front end lists both pages. `tests/front/venues.test.ts` covers the filing by country, the search's every match, the counts and `countOf`, `toggled`, and the dialog's lines before and after; the templates are not tested (SPEC Testing). Verified by `deno task test` (422 passed, 0 failed), `deno task check`, `deno lint server front scripts tests` and `deno task build`; and on a copy of `data/boxing.db` served on another port: `/venues` and `/venues/1` answer the app, `GET /api/venues` gives 227 venues and 316 nights, and merging "Manchester Arena, Manchester, England" into "…, UK" made 18 Dec 2021 one event of 12 bouts, card order 1 to 12, with `PRAGMA foreign_key_check` empty. The pages have not been looked at in a browser. For Erez, at `/venues`: the countries folded, opening one shows its venues with their nights; typing "manchester" lists every Manchester venue; a venue opens its page with its nights and bouts; "Edit venue" fixes it; "Merge…" shows what moves and which nights become one before it does it, and lands on the venue kept. The links box stays open on the decision above; the last box, the merges after the import, is his.

The review above was answered in this commit; its lines on what a page shows were checked on their code paths, and are in Erez's browser check with the rest.

Reviewed by: a read-only Plan subagent carrying out `docs/reviewer.md`, and a read-only Plan subagent carrying out the Unities design reader's brief; their findings are the review above.

## Review · 2026-12-08 (rows, order, Edit)

By the cold reader and the design reader, on the staged diff before its commit. The design reader found nothing.

### The links box is ticked "(test)" with no test of the link

**Found** — `tasks/venues-page.md`, box 4: ticked on Erez's acceptance of the decision on where the venue's link is, but its wording still claims a test, and no test covers the event card's link.

**Done when**

- [x] Box 4 is read → it says its evidence is the decision, the code path and Erez's acceptance, not a test
- [x] The events page's rows and the scorecard's crumb → still open the event only (unchanged by this diff)

**Not asked** — No template tests; no more venue links.

### The change had no record

**Found** — the staged diff carried no `## What was done` section.

**Done when**

- [x] The commit is read → it has one, dated 2026-12-08, naming the order, Edit, the rows and the country's size, why box 4 was ticked, the commands run, and `Reviewed by:`
- [x] The earlier records and reviews → unchanged

**Not asked** — Nothing rewritten in earlier sections.

## What was done

2026-12-08. Erez's first look at `/venues` in the browser: a country's name broke inside a word ("Australia"), a venue's city sat beside its name on some rows and under it on others, the venues seemed in no order, and Edit was only on the venue's page. `front/venues-page.ts`: `byCountry` orders each country's venues by name, then city; each row has "Edit" (`VenuesPage.edit`, the venue form, the list read again after, even on Cancel) beside "Merge…". `front/style.css`: under `.venues-page`, one venue a row with its city always under its name, and the country's name at 2.25rem with no break inside a word. SPEC's Front end says it; the decision above records it. `tests/front/venues.test.ts`: the order by name, and two venues of one name ordered by city. Box 4 is ticked on Erez's acceptance of where the venue's link is (the box says why it is not a test). Verified by `deno task test` (422 passed, 0 failed), `deno task check` and `deno lint front tests` clean, and `deno task build`; and on a copy of `data/boxing.db` served on another port, in a browser at 1440 and 800 wide: no country's name breaks inside a word (North Ireland, Northern Ireland and United Kingdom break between theirs), no row's name and city share a line or split, Australia's venues read Bankwest Stadium to Win Entertainment Centre, and a row's Edit opens "Edit venue" with that venue's four parts. For Erez: the same look at `/venues`, and Edit from a row saving a fix that shows in the list.

Reviewed by: a read-only Plan subagent carrying out `docs/reviewer.md`, and a read-only Plan subagent carrying out the Unities design reader's brief; their findings are the review above.

## Review · 2026-12-08 (deleting an empty venue)

By the cold reader and the design reader, on the staged diff before its commit. The cold reader found every box and decision to hold, and noted the point below; the design reader raised it as a finding.

### A refused delete leaves the page as it was read

**Found** — `front/venues-page.ts` and `front/venue-page.ts`: the pages acted only on a delete that worked. One refused with a 409 (an event came there since the page was read) or a 404 (the venue already gone), then closed, left the row or page showing no nights and offering Delete, where the merge beside it reads the list again whatever the answer.

**Done when**

- [x] Delete refused with 409, the dialog closed → the venues page reads the list again, and the row shows its nights and no Delete; the venue's page reads again and shows the event, with no Delete
- [x] Delete answering 404 → the venues page reads again and the row is gone; the venue's page says there is no such venue, as after a merge
- [x] Delete answering 204 → as before: the venues page reads again, the venue's page goes to `/venues`
- [x] The dialog closed without confirming → read again, harmless, as the merge does

**Not asked** — No check before the request and no polling: the server's 409, decided inside the transaction, settles it.

## What was done

2026-12-08. A venue with no events can be deleted (the decision above, which supersedes D119 for such a venue only). `server/api/venues.ts`: `DELETE /api/venues/:id` answers 204 for a venue no event is held at, 409 ("the venue has n event(s); merge it into another instead") for one with events, and 404 for one not there, the count and the delete in one transaction. `front/venue-form.ts`: `deleteVenue`, a question naming the venue in one line, then the request; a refusal shows in the dialog. `front/venues-page.ts` and `front/venue-page.ts`: "Delete" on a venue with no nights only, beside Edit and Merge…; afterwards the list is read again, and the venue's page goes to `/venues` once deleted or is read again if not. SPEC's API table and Front end say it. `tests/api/venues-page.test.ts`: an empty venue deleted and a used one untouched; a venue with events refused with 409 and left with its event, and 999 and `abc` 404s. The new box is ticked on those tests and, for its "after a question", the code path. Verified by `deno task test` (424 passed, 0 failed), `deno task check` and `deno lint server front tests` clean, `deno task build`; and on a copy of `data/boxing.db` served on another port, in a browser: "Pechanga Resort Casino" (no events) shows Delete on its page and "Pechanga Arena" (4) does not; Delete asks "Pechanga Resort Casino, Temecula, CA, USA has no events. Delete it?", and approved, the page goes to `/venues` and `GET /api/venues/174` is a 404 (183 venues to 182); in Australia only "WIN Entertainment Centre" has Delete on its row, and deleting it reads the list again without it (181). The re-read after a refused delete was checked on its code path. The real database is untouched: for Erez, Delete on those two venues at `/venues`.

Reviewed by: a read-only Plan subagent carrying out `docs/reviewer.md`, and a read-only Plan subagent carrying out the Unities design reader's brief; their findings are the review above.
