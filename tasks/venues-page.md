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
- [ ] Claude: a venues page lists every venue with its city, region, country and the number of nights scored there, found by any part of it, as the fighters page finds a fighter (test)
- [ ] Claude: a venue's page lists its events, newest first, each opening its event, and the venue can be fixed there with the venue form (test)
- [x] Claude: two venues are merged into one: the duplicate's events move to the one kept, the duplicate is gone, and an event of each on the same day is refused or settled as a decision of this task says (tests of what the requests leave in the database)
- [ ] Claude: every page that names a venue links to its venue's page (test)
- [ ] `deno task test` and `deno task check` run green by Claude
- [ ] Erez: after the sheet's import, the venues that are one place written two ways (UK and England, TX and Texas, the MGM Grand's names) merged from the page, and their nights all under the one kept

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

