# TBRB rankings

The Transnational Boxing Rankings Board publishes men's rankings at
`https://tbrb.org/mens-rankings` — one champion plus a top ten per weight
class, updated roughly weekly (Wednesdays). The site is barely maintained
and keeps monthly archives only from 2012 to October 2023. The user compiled
rankings by hand until April 2024 and gave up; the gap to today is to be
filled by hand from archive.org captures, once the tooling exists.

What the app wants from this: for every bout, each fighter's TBRB standing
*on the date of the fight* (champion / rank N / unranked), and on the
fighter card, their standing now and over time. "Now" is their rank on
each class's latest list that names them, with that list's date
(`currentRanks`, `GET /api/fighters/:id/standing`); a class whose latest
list leaves them off is unranked, and is not shown.

## Model

`tbrb_snapshot(snapshot_date, weight_class_id, rank, fighter_name,
fighter_id?)` — one row per listed name per snapshot. `rank` 0 is the
champion. A snapshot is the whole list for one class on one date.

The standing "as of" a date is the last snapshot prior to it, weekly or
monthly (D25): a list dated the fight day counts, and no list is too old
to count. A fighter on that list has its rank
(0 is champion); a fighter not on it was unranked for that fight. There is
no "unknown" standing. A bout's as-of rank is copied into the bout's
snapshot columns at finalise (SPEC §7), and the importer fills it for
historical bouts from whatever snapshots exist. When the history tool
(task 13) stores an older snapshot, it re-derives the as-of rank of every
bout whose date the new snapshot now governs, since those bouts were
imported before the history existed. Only the list of the bout's own
weight class counts: a fighter ranked in another class is unranked for that
fight. A bout at a contracted weight has no class, so it has no TBRB
standing and stores none (`tasks/tbrb-rank-across-classes.md`).

Names link to fighters only through `fighter_alias` (D14). Unlinked names
are listed on a small admin page (`/tbrb`, the header's "TBRB"; `GET /api/tbrb/names`), each with where
it last stood and the fighters it may be: the exact full name first, then
close spellings — case, accents and punctuation aside, "ks" for "x" and the
like, a last name within one letter (two from eight letters) and a
first name within one letter (two from eight letters) or an initial
(`server/tbrb/suggest.ts`, D173). A suggestion is
never a link. Linking one (`POST /api/tbrb/names/link`) creates the alias,
retro-links every snapshot row with that name, and re-reads the copied
rank of every bout of that fighter's (D171); so does a merge, for the
target (D175). A name that is no fighter of
the user's can be hidden from the list (`PUT /api/tbrb/names/hidden`); its
rows stay, it is listed apart, and it can be shown again or linked (D172).

## Current rankings (task 12)

- `server/tbrb/parse.ts`: `parseRankings(html)` reads the page into one
  list per class, each row a rank (0 for the crowned champion) and a name.
  Pure, tested against a saved copy of the page in
  `tests/fixtures/tbrb/tbrb-YYYY-MM-DD.html` (refresh the fixture when the
  parser breaks; keep the old one as a regression). A class is known by the
  limit in pounds its heading gives, never by its name (the board's "Junior
  Welterweight" is the app's Super Lightweight); Heavyweight's "+200lbs" is
  the class with no limit. A vacant title stores no champion. The parse is
  all or nothing: the page must give the board's seventeen classes, each
  under its own heading and ranked 1, 2, 3 … (two the board ranks equal
  share a rank and the next skips it, "5, 5, 7", or runs on, "5, 5, 6",
  one or the other throughout the list; D181, D191), and a heading, row, table or
  name it does not understand throws, so a changed page stores nothing. The
  parser only parses; fetching the page is the daily script's.
- `scripts/tbrb-daily.ts`: fetch the page, parse it, and hand the lists to
  `server/tbrb/store.ts`, which stores a class's list under today's date
  (the machine's own) only where it differs from that class's last list on
  or before today. Same fighters at the same ranks, champion included, is
  the same list; a title falling vacant or filled is a change. A list that
  changes again the same day replaces that day's, or, if it is back to the
  list before, leaves only that one. A date before a class's latest list is
  refused: the daily run only adds the newest list. All seventeen classes
  are stored in one transaction, or none. A bout's copied rank is re-read
  when a stored list or a linked name changes it (task 12's linking). Names link by exact alias only (D14).
  Run daily by launchd on the laptop until deploy, by a systemd user timer
  on the Atrium machine after (SETUP.md). A missed day only dates a change
  a day late; a list the board replaced within a longer gap is missed, and
  task 13's tool can file it from an archive capture.
- Failure (site down, a page the parser does not understand, no lists)
  prints why to the log and exits 1, storing nothing.

## History tool (task 13)

The board's page is captured on archive.org about monthly: as
`tbrb.org/rankings` from January 2023 to December 2024, as
`tbrb.org/mens-rankings` from January 2025. A capture is the same page as
today's, and the daily run's parser reads it as archive.org serves it,
toolbar and rewritten links included (`tests/fixtures/tbrb/archive-*.html`).
The board's own misprints stop a page like any other surprise: the capture
of 2023-01-24 ranks Junior Welterweight 1 … 5, 7, 8, 9, 9, 10, and is
refused with that reason; the next capture is the way round it.

`POST /api/tbrb/snapshots/preview` with `{date, html}` (a pasted page) or
`{date, url}` (fetched by the server, `server/tbrb/fetch.ts`) answers what
filing the page under that date would do, by doing it and rolling it back:
per class, the rows and which fighter each name links to, whether the list
is stored or is the same as the list before it, and the bout ranks that
would change. `POST /api/tbrb/snapshots` files it. The date is the one the
user gives; it may not be after today. Filing goes through the daily run's
rule (`server/tbrb/store.ts`): a list is stored only if it differs from its
class's list before that date; a list already under that date is replaced;
and if the class's next list is now a copy of the one standing from this
date, that copy goes, because the change it recorded happened earlier. The
bouts of each class from that date on are re-read (D171). The page for it is
`/tbrb/history`, linked from the TBRB names page. Every filing is logged
(`tbrb_filing`, `GET /api/tbrb/filings`) with its date, its address and
what it did, since a page that repeats the lists before it stores nothing;
the page lists the filings month by month from January 2023, beside
the days lists were stored with no filing (the daily run's;
`GET /api/tbrb/dates`), so the months not yet walked show (D188,
`tasks/filed-shows-stored-days.md`).

`deno task tbrb-reread` (`scripts/tbrb-reread.ts`) is the back-fill: it
reads every classed bout's copied rank again from the lists stored now
(`rereadEveryRank`, `server/tbrb/reread.ts`), and says how many changed;
`-- --dry-run` says how many would, and writes nothing: it refuses a
database a migration behind rather than migrate it, and the script
refuses a path with no database at it rather than make one. Since every
filing, link and merge already re-reads the bouts it touches (D171, D175),
it should find nothing; it is the check after a run of filings or an
import (D189). The user walks
the gap one page at a time; automating the archive.org walk is out of
phase 1.

tbrb.org's own archive (`tbrb.org/rankings-archive`) holds a list a month
from 11 October 2012 to 9 October 2023, 133 months on one page, each
written as text ("Champion: …", "1. …") under class names with no limits.
`server/tbrb/archive.ts` cuts the page into its months
(`GET /api/tbrb/archive`) and reads a month's text into the same lists as
the page parser, held to the same rules; its class names are matched to
limits by a table ("Jr." is "Junior"), since the archive gives none. A rank
may be written "1. Name", "1 Name", "1: Name" or "1.Name", a champion
"Champion: Name" or "Champion Name", a vacant title "Championship: Open"
or "Champion: Vacant" and nothing more; a name may hold commas and brackets ("Gary Russell,
Jr.", "Tepparith Kokeitgym (Singwancha)"). A numbered list is numbered as a
browser shows it, from its `start`. As fetched on 2026-12-01, 115 months
read as written, one of them ("March", 2014) with no day; two are empty,
and sixteen hold a misprint ("eavyweight", "Bantamweigh t", "Cesar Juarez
bumped out", a class twice, ranks out of order), which Erez corrects in the
history tool before filing, one month at a time (D190). Each filing is
logged with the archive's address and the month's title, so the tool marks
the months filed. Three months write a tie without skipping ("5, 5, 6"),
which is read as printed (D191).

## Not stored

Women's rankings, pound-for-pound, the board's commentary. Other bodies.
