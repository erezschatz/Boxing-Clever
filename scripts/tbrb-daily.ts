// The daily TBRB run (TBRB.md, "Current rankings"; task 12): fetch the men's
// rankings page, parse it, and store each class's list under today's date
// where it changed since the last one stored.
//
//   deno task tbrb-daily                       tbrb.org, today, into BOXING_DB or data/boxing.db
//   deno task tbrb-daily -- --url <url>        another page (a saved copy, as file:///…)
//   deno task tbrb-daily -- --date 2026-11-28  stored under that date instead of today
//
// Run once a day by launchd on the laptop until deploy (scripts/tbrb-daily.plist,
// SETUP.md), by a systemd timer after. Any failure (the site down, a page the
// parser does not understand, no lists at all) prints why and exits 1 with
// nothing stored; the next day's run catches the change.
import { parseArgs } from 'node:util';
import { databasePath, openDatabase } from '../server/db/connection.ts';
import { migrate } from '../server/db/migrate.ts';
import { fetchRankingsPage } from '../server/tbrb/fetch.ts';
import { parseRankings } from '../server/tbrb/parse.ts';
import { storeChangedLists, today } from '../server/tbrb/store.ts';

const TBRB_URL = 'https://tbrb.org/mens-rankings';

const stamp = () => new Date().toISOString();

try {
  const { values } = parseArgs({
    // `deno task tbrb-daily -- --date …` hands the script the `--` too.
    args: Deno.args[0] === '--' ? Deno.args.slice(1) : Deno.args,
    options: { url: { type: 'string' }, date: { type: 'string' } },
  });
  const url = values.url ?? TBRB_URL;
  const date = values.date ?? today();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`not a date: ${date}`);

  const lists = parseRankings(await fetchRankingsPage(url));
  if (lists.length === 0) throw new Error(`${url} gave no TBRB lists`);

  const db = openDatabase(databasePath());
  migrate(db);
  const report = storeChangedLists(db, lists, date);
  console.log(
    `${stamp()} tbrb-daily ${date}: ${report.stored.length} stored, ${report.unchanged} unchanged, ` +
      `${report.reread} bout ranks re-read` +
      (report.stored.length > 0 ? ` (${report.stored.join('; ')})` : ''),
  );
} catch (err) {
  console.error(`${stamp()} tbrb-daily failed, nothing stored: ${(err as Error).message}`);
  Deno.exit(1);
}
