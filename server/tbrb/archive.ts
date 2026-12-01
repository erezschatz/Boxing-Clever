// The board's own text archive, tbrb.org/rankings-archive (TBRB.md, "History
// tool"; tasks/tbrb-text-archive.md): a list a month from 11 October 2012 to
// 9 October 2023, every month on one page, folded under its date. A month is
// text, not tables: a class's name with no limit ("Jr. Middleweight"), then
// its champion ("Champion: Saul Alvarez", "Championship: Open"), then "1. …"
// to "10. …", sometimes as a numbered HTML list instead.
//
// `splitArchive` cuts the page into its months, each as plain text, one line
// a class, a champion or a rank, which Erez can read and correct before it
// is filed (D190). `parseArchiveMonth` reads one month's text into the same
// lists the page parser gives, held to the same rules: the board's seventeen
// classes each once (D166), the ranks in order with ties (D181), and
// anything it does not understand throws, so a month with a typo or a note
// in it is refused with the line that stopped it (D164).
//
// Pure: no I/O.
import { checkBoardClasses, checkRanks, clean, type TbrbList, type TbrbRow } from './parse.ts';

export const ARCHIVE_URL = 'https://tbrb.org/rankings-archive';

// The address a month is filed from, for the log (D188): the archive's,
// with the month's title as its fragment, so the log says which month a
// filing was, whatever day it was filed under (D190).
export function archiveSource(title: string): string {
  return `${ARCHIVE_URL}#${encodeURIComponent(title)}`;
}

export type ArchiveMonth = {
  title: string; // as the board wrote it: "9 October 2023", "March"
  date: string | null; // the title's day, or null when it gives none
  text: string; // the month, a line per class, champion or rank
};

// The board's class names, by limit (D163); "Jr." is "Junior", any case.
const CLASS_NAMES: Record<string, number | null> = {
  'heavyweight': null,
  'cruiserweight': 200,
  'light heavyweight': 175,
  'super middleweight': 168,
  'middleweight': 160,
  'junior middleweight': 154,
  'welterweight': 147,
  'junior welterweight': 140,
  'lightweight': 135,
  'junior lightweight': 130,
  'featherweight': 126,
  'junior featherweight': 122,
  'bantamweight': 118,
  'junior bantamweight': 115,
  'flyweight': 112,
  'junior flyweight': 108,
  'strawweight': 105,
};

const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

const TOGGLE =
  /<a class="elementor-toggle-title"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<div id="elementor-tab-content-[^"]*"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/gi;

export function splitArchive(html: string): ArchiveMonth[] {
  return [...html.matchAll(TOGGLE)].map((m) => {
    const title = clean(m[1]);
    return { title, date: archiveDate(title), text: monthText(m[2]) };
  });
}

// "9 October 2023", "11 October 2012 (Inaugural Rankings)" → its ISO day;
// a title that is no whole day ("March") → null.
export function archiveDate(title: string): string | null {
  const m = title.match(/^(\d{1,2}) ([A-Za-z]+) (\d{4})\b/);
  if (!m) return null;
  const month = MONTHS.indexOf(m[2].toLowerCase());
  if (month < 0) return null;
  const [day, year] = [Number(m[1]), Number(m[3])];
  const d = new Date(Date.UTC(year, month, day));
  if (d.getUTCDate() !== day || d.getUTCMonth() !== month) return null;
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

// A month's HTML as lines: a break, a paragraph's or a list item's end is a
// line's end; a numbered list's items are numbered as a browser shows them,
// from its `start` (the board writes "1 Errol Spence Jr." and then a list
// starting at 2) or from 1; the
// rest of the markup goes, entities are decoded, spaces collapsed and empty
// lines dropped. An entity the page parser would refuse is kept as written,
// so the line is refused when read, where Erez can see and correct it.
export function monthText(html: string): string {
  const numbered = html.replace(
    /<ol\b([^>]*)>([\s\S]*?)<\/ol>/gi,
    (_, attributes: string, items: string) => {
      const start = attributes.match(/\bstart\s*=\s*["']?(\d+)/i);
      let n = start ? Number(start[1]) - 1 : 0;
      return items.replace(/<li\b[^>]*>/gi, () => `\n${++n}. `);
    },
  );
  return numbered
    .split(/<br\s*\/?>|<\/p>|<\/li>|<\/h\d>|<\/div>/i)
    .map((line) => {
      try {
        return clean(line);
      } catch {
        return line.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
      }
    })
    .filter((line) => line !== '' && line !== 'Toggle Content')
    .join('\n');
}

// One month's text read into the seventeen lists, or an error naming the
// first line it does not understand.
export function parseArchiveMonth(text: string): TbrbList[] {
  const lists: TbrbList[] = [];
  let current: TbrbList | null = null;
  let ranked = false; // whether the current class has a rank yet
  text.split('\n').forEach((raw, i) => {
    const line = raw.replace(/\s+/g, ' ').trim();
    if (line === '') return;
    const where = `line ${i + 1}, "${line}"`;
    const cls = classOf(line);
    if (cls !== undefined) {
      if (lists.some((l) => l.lbs === cls)) throw new Error(`TBRB: ${where}: a class twice`);
      current = { heading: line, lbs: cls, rows: [] };
      lists.push(current);
      ranked = false;
      return;
    }
    if (!current) throw new Error(`TBRB: ${where}: comes before any class`);
    // A vacant title, "Championship: Open" or "Champion: Vacant", and
    // nothing after; a champion, "Champion: Name" or "Champion Name". Any
    // other line that starts so ("Champion:", "Championship: Name") is
    // refused below, with the rest.
    const vacant = /^champion(?:ship)?\s*:?\s*(open|vacant)$/i.test(line);
    const champion = vacant ? null : line.match(/^champion(?:\s*:\s*|\s+)(\S.*)$/i);
    if (vacant || champion) {
      if (ranked || current.rows.some((r) => r.rank === 0)) {
        throw new Error(`TBRB: ${where}: a champion after the class's list has begun`);
      }
      if (champion && /^(open|vacant)\b/i.test(champion[1])) {
        throw new Error(`TBRB: ${where}: neither a champion nor a vacant title`);
      }
      if (champion) current.rows.push({ rank: 0, name: nameOf(champion[1], where) });
      return;
    }
    const rank = line.match(/^([1-9]\d*)\s*[.:]?\s*(\D.*)$/);
    if (rank) {
      const name = nameOf(rank[2], where);
      if (current.rows.some((r) => r.name === name)) {
        throw new Error(`TBRB: ${where}: ${name} twice under ${current.heading}`);
      }
      current.rows.push({ rank: Number(rank[1]), name });
      ranked = true;
      return;
    }
    throw new Error(`TBRB: ${where}: not a class, a champion or a rank`);
  });
  if (lists.length === 0) throw new Error('TBRB: the month has no classes');
  for (const list of lists) checkRanks(list.heading, list.rows as TbrbRow[]);
  checkBoardClasses(lists);
  return lists;
}

function classOf(line: string): number | null | undefined {
  const key = line.toLowerCase().replace(/^jr\.?\s+/, 'junior ');
  return key in CLASS_NAMES ? CLASS_NAMES[key] : undefined;
}

// A name is letters, with spaces, full stops, commas, apostrophes, hyphens
// and brackets between: "Srisaket Sor. Rungvisai", "Gary Russell, Jr.",
// "O’Shaquie Foster", "Tepparith Kokeitgym (Singwancha)", as the board
// wrote them. Anything else (a "*", a digit) stops the month.
function nameOf(name: string, where: string): string {
  if (!/^\p{L}[\p{L}\p{M} .,'’‘()-]*$/u.test(name)) {
    throw new Error(`TBRB: ${where}: "${name}" is not a name`);
  }
  return name;
}
