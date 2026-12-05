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
- [ ] Claude: two venues are merged into one: the duplicate's events move to the one kept, the duplicate is gone, and an event of each on the same day is refused or settled as a decision of this task says (tests of what the requests leave in the database)
- [ ] Claude: every page that names a venue links to its venue's page (test)
- [ ] `deno task test` and `deno task check` run green by Claude
- [ ] Erez: after the sheet's import, the venues that are one place written two ways (UK and England, TX and Texas, the MGM Grand's names) merged from the page, and their nights all under the one kept

## Decisions

### 2026-12-05 · Venues written two ways are made one in the app, after the imports, not in the sheet before them

**Decision** — The sheet is imported with its venues as written. A venue written two ways, by the sheet or by v1, is made one afterwards on a venues page that merges two venues, as the fighters page's merge does for fighters. Erez: "do a normalization after we import everything rather than this".
**Rejected** — Changing the sheet's cells to the spellings already in the database before the import: it fixes only the new venues, while v1's already disagree among themselves (UK and England, three MGM Grands). Matching venues loosely in the import (ignoring region or country, or treating UK and England as one): a guess, where D117 matches on all four parts.
**Why** — The duplicates are mostly v1's and already here, so they need a merge in the app whatever the import does; with one, the sheet's spellings are fixed the same way, once, by Erez, who knows which name is right.
