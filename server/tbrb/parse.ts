// TBRB's men's rankings page read into one list per weight class (TBRB.md,
// "Current rankings"). The page is a WordPress build: each class is an <h2>
// heading that names its limit, "Junior Welterweight (140lbs/63.5kg)", then a
// TablePress table whose rows are the rank (or the champion's crown), the
// name, the record, the nationality and last week's rank. Only the rank and
// the name are kept; TBRB.md says what is not stored.
//
// A class is known by its limit in pounds, never by its name (D163): the
// board says "Junior Welterweight" where the app says "Super Lightweight".
// Heavyweight is "+200lbs", the class with no limit, so its `lbs` is null,
// as in the weight_class table.
//
// The parse is all or nothing (D164). Anything on the page it does not
// understand throws, so a changed page stores nothing rather than a wrong
// list: every class the board ranks must be there, each under its own
// heading, each list ranked 1, 2, 3 …, two fighters the board ranks equal
// sharing a rank and the next one skipping it (5, 5, 7; D181). A page with no class
// headings and no tables gives no lists, and the caller treats that as a
// failure too (TBRB.md: never store an empty snapshot).
//
// Pure: no I/O.

export type TbrbRow = { rank: number; name: string };
export type TbrbList = { heading: string; lbs: number | null; rows: TbrbRow[] };

// The seventeen classes the board ranks, by limit; null is Heavyweight.
const BOARD_CLASSES = [
  null,
  200,
  175,
  168,
  160,
  154,
  147,
  140,
  135,
  130,
  126,
  122,
  118,
  115,
  112,
  108,
  105,
];

const H2 = /<h2\b[^>]*>([\s\S]*?)<\/h2>/gi;
const TABLE = /<table\b[^>]*class="[^"]*tablepress[^"]*"[^>]*>([\s\S]*?)<\/table>/gi;
const LIMIT = /\(\s*(\+?)(\d+(?:\.\d+)?)\s*lbs\s*\//i;
const CROWN = /<img[^>]*crown/i;
// The board writes a vacant title as "OPEN (since Naoya Inoue abdicated
// 1/16/2023)" in the champion's row, under the crown; "Vacant" is allowed too.
const VACANT = /^(open|vacant)\b/i;

export function parseRankings(html: string): TbrbList[] {
  // Any heading that names a weight is a class heading, and must give its
  // limit the way the board writes it. Only a class heading's text is
  // decoded strictly; any other heading ("Rankings &raquo;") is only looked at.
  const headings = [...html.matchAll(H2)].map((m) => {
    const isClass = /weight/i.test(stripTags(m[1]));
    return { at: m.index!, isClass, text: isClass ? clean(m[1]) : stripTags(m[1]) };
  });
  const tables = [...html.matchAll(TABLE)].map((m) => ({ at: m.index!, body: m[1] }));
  const classHeadings = headings.filter((h) => h.isClass);
  for (const h of classHeadings) {
    if (!LIMIT.test(h.text)) throw new Error(`TBRB: no limit in pounds in "${h.text}"`);
  }
  if (classHeadings.length === 0 && tables.length === 0) return [];

  // Each table belongs to the heading nearest above it, which must be a class
  // heading, and each class heading has exactly one table.
  const byHeading = new Map<number, string[]>();
  for (const table of tables) {
    const above = headings.filter((h) => h.at < table.at).at(-1);
    if (!above || !classHeadings.includes(above)) {
      throw new Error(`TBRB: a table under no class heading${above ? ` ("${above.text}")` : ''}`);
    }
    byHeading.set(above.at, [...(byHeading.get(above.at) ?? []), table.body]);
  }

  const lists: TbrbList[] = [];
  for (const h of classHeadings) {
    const found = byHeading.get(h.at) ?? [];
    if (found.length !== 1) throw new Error(`TBRB: ${found.length} tables under ${h.text}`);
    const lbs = limitOf(h.text);
    if (lists.some((l) => l.lbs === lbs)) throw new Error(`TBRB: two lists for ${h.text}`);
    lists.push({ heading: h.text, lbs, rows: rowsOf(h.text, found[0]) });
  }

  checkBoardClasses(lists);
  return lists;
}

// The lists must be the board's seventeen classes, each once (D166); the
// board's text archive is held to the same (server/tbrb/archive.ts).
export function checkBoardClasses(lists: TbrbList[]): void {
  const missing = BOARD_CLASSES.filter((lbs) => !lists.some((l) => l.lbs === lbs));
  const strange = lists.filter((l) => !BOARD_CLASSES.includes(l.lbs));
  if (missing.length > 0 || strange.length > 0) {
    throw new Error(
      `TBRB: the classes are not the board's: missing ${
        missing.map(String).join(', ') || 'none'
      }, ` +
        `unknown ${strange.map((l) => l.heading).join(', ') || 'none'}`,
    );
  }
}

function limitOf(heading: string): number | null {
  const m = heading.match(LIMIT)!;
  return m[1] === '+' ? null : Number(m[2]);
}

function rowsOf(heading: string, table: string): TbrbRow[] {
  // Every <tbody>, and rows split at each <tr> rather than matched to their
  // </tr>, which HTML lets a page leave out: no row is lost or merged.
  const bodies = [...table.matchAll(/<tbody\b[^>]*>([\s\S]*?)(?:<\/tbody>|$)/gi)];
  if (bodies.length === 0) throw new Error(`TBRB: no rows under ${heading}`);
  const trs = bodies.flatMap((b) => b[1].split(/<tr\b/i).slice(1));

  const rows: TbrbRow[] = [];
  trs.forEach((tr, i) => {
    const cells = cellsOf(heading, tr);
    const mark = cells.get('1') ?? '';
    const name = clean(cells.get('2') ?? '');
    const markText = clean(mark);
    // A vacant title is the champion's row with no one in it, crowned or
    // not, at the head of the list: there is no champion to store.
    if (i === 0 && (CROWN.test(mark) || markText === '') && (name === '' || VACANT.test(name))) {
      return;
    }
    let rank: number;
    if (CROWN.test(mark)) rank = 0;
    else if (/^\d+$/.test(markText)) rank = Number(markText);
    else throw new Error(`TBRB: a row under ${heading} has no rank: "${markText}"`);
    if (name === '') throw new Error(`TBRB: rank ${rank} under ${heading} has no name`);
    if (VACANT.test(name)) throw new Error(`TBRB: rank ${rank} under ${heading} is "${name}"`);
    if (rows.some((r) => r.name === name)) {
      throw new Error(`TBRB: ${name} twice under ${heading}`);
    }
    rows.push({ rank, name });
  });
  checkRanks(heading, rows);
  return rows;
}

// A list has someone on it, and its ranks run 1, 2, 3 … in order (D166,
// D181); the board's text archive is held to the same.
export function checkRanks(heading: string, rows: TbrbRow[]): void {
  if (rows.length === 0) throw new Error(`TBRB: an empty list under ${heading}`);
  // The ranks run 1, 2, 3 … in order, after the champion if there is one. A
  // tie is the rank above it again. After a tie the list either skips, the
  // next rank its place in the list, as the live page writes it ("5, 5, 7";
  // D181), or runs on, as the board's text archive often does ("5, 5, 6";
  // D191), but one or the other throughout: a list that mixes them, or any
  // other repeat or gap, throws.
  const ranked = rows.filter((r) => r.rank > 0).map((r) => r.rank);
  const skips = (rank: number, i: number) => rank === i + 1 || (i > 0 && rank === ranked[i - 1]);
  const runsOn = (rank: number, i: number) =>
    i === 0 ? rank === 1 : rank === ranked[i - 1] || rank === ranked[i - 1] + 1;
  const ordered = ranked.every(skips) || ranked.every(runsOn);
  if (!ordered || rows.some((r, i) => r.rank === 0 && i > 0)) {
    throw new Error(`TBRB: the ranks under ${heading} do not run in order: ${ranked.join(', ')}`);
  }
}

// A row's cells by column number, each cell split at its <td> as the rows
// are at their <tr>.
function cellsOf(heading: string, tr: string): Map<string, string> {
  const cells = new Map<string, string>();
  for (const td of tr.split(/<td\b/i).slice(1)) {
    const column = td.match(/^[^>]*class="[^"]*column-(\d+)/i);
    if (!column) continue;
    if (cells.has(column[1])) {
      throw new Error(`TBRB: column ${column[1]} twice in a row under ${heading}`);
    }
    cells.set(column[1], td.slice(td.indexOf('>') + 1).split(/<\/td>|<\/tr>/i)[0]);
  }
  return cells;
}

// Cell text as a person reads it: tags gone, entities decoded, spaces
// collapsed. WordPress writes ’ and & as numeric entities; a named entity
// is decoded when it is one a name can hold, and any other throws, so no
// name is kept with "&eacute;" in it. Every entity is decoded in one pass,
// so an ampersand however written ("&amp;", "&#038;") is never read as the
// start of another: "&#038;eacute;" stays the text "&eacute;". An entity
// with no semicolon ("Jos&eacute X") throws.
const NAMED: Record<string, string> = {
  nbsp: ' ',
  quot: '"',
  apos: "'",
  lt: '<',
  gt: '>',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  oslash: 'ø',
  Oslash: 'Ø',
  szlig: 'ß',
  aelig: 'æ',
  AElig: 'Æ',
  eth: 'ð',
  ETH: 'Ð',
  thorn: 'þ',
  THORN: 'Þ',
};
const ACCENTS: Record<string, string> = {
  acute: '́',
  grave: '̀',
  circ: '̂',
  tilde: '̃',
  uml: '̈',
  cedil: '̧',
  ring: '̊',
  caron: '̌',
};

export function clean(s: string): string {
  const text = s.replace(/<[^>]*>/g, ' ');
  const unended = text.match(/&#?[a-zA-Z0-9]+(?![a-zA-Z0-9;])/);
  if (unended) throw new Error(`TBRB: an entity with no semicolon: ${unended[0]}`);
  return text
    .replace(/&(#\d+|#x[0-9a-f]+|[a-zA-Z][a-zA-Z0-9]*);/gi, (entity, name: string) => {
      if (name[0] === '#') {
        const hex = name[1] === 'x' || name[1] === 'X';
        return String.fromCodePoint(parseInt(name.slice(hex ? 2 : 1), hex ? 16 : 10));
      }
      if (name === 'amp') return '&';
      if (name in NAMED) return NAMED[name];
      const accented = name.match(/^([a-zA-Z])(acute|grave|circ|tilde|uml|cedil|ring|caron)$/);
      if (accented) return (accented[1] + ACCENTS[accented[2]]).normalize('NFC');
      throw new Error(`TBRB: an entity the parse does not know: ${entity}`);
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(s: string): string {
  return s.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}
