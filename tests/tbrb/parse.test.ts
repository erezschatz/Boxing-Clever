// TBRB's rankings page read into lists (TBRB.md, "Current rankings"; task
// 12). Tier 1: the parse is pure. The saved page in tests/fixtures/tbrb is
// tbrb.org/mens-rankings as it stood on 2026-11-28; the cases it does not
// show are that page changed in one place, or a small page built below.
import { deepStrictEqual, strictEqual as assertEquals, throws } from 'node:assert/strict';
import { parseRankings } from '../../server/tbrb/parse.ts';

const FIXTURES = new URL('../fixtures/tbrb/', import.meta.url);
const live = Deno.readTextFileSync(new URL('tbrb-2026-11-28.html', FIXTURES));
const LIMITS = [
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

// The live page with one thing replaced; the replaced text must be there.
function changed(from: string | RegExp, to: string): string {
  const out = live.replace(from, to);
  if (out === live) throw new Error(`fixture has no ${from}`);
  return out;
}

// A page in the live page's markup with all seventeen classes, each a crowned
// champion and one ranked fighter, and Flyweight's rows as given. A row is
// [mark, name], where the mark '*' is the champion's crown.
const crown = '<img src="https://tbrb.org/wp-content/uploads/2021/03/Messaging-crown-icon.png" />';
type Rows = [string, string][];
const table = (
  rows: Rows,
  tbody = (inner: string) => `<tbody class="row-striping">${inner}</tbody>`,
) =>
  `<table id="tablepress-2" class="tablepress tablepress-id-2">
   <thead><tr class="row-1"><td class="column-1"></td><th class="column-2">Name</th></tr></thead>
   ${tbody(rows.map(row).join(''))}</table>`;
const row = ([mark, name]: [string, string], i: number) =>
  `<tr class="row-${i + 2}"><td class="column-1">${mark === '*' ? crown : mark}</td>` +
  `<td class="column-2">${name}</td><td class="column-3">1-0-0 (1)</td></tr>`;
function page(flyweight: Rows | string): string {
  return LIMITS.map((lbs) => {
    const heading = lbs === null
      ? 'Heavyweight (+200lbs/+91kg)'
      : `Class ${lbs}weight (${lbs}lbs/1kg)`;
    const body = lbs !== 112
      ? table([['*', `Champ ${lbs}`], ['1', `First ${lbs}`]])
      : typeof flyweight === 'string'
      ? flyweight
      : table(flyweight);
    return `<h2 class="elementor-heading-title">${heading}</h2>${body}`;
  }).join('\n');
}
const flyRows = (p: string) => parseRankings(p).find((l) => l.lbs === 112)!.rows;

Deno.test('the live page gives every class TBRB ranks, by its limit in pounds', () => {
  const lists = parseRankings(live);
  deepStrictEqual(lists.map((l) => l.lbs), LIMITS);
  for (const list of lists) {
    deepStrictEqual(list.rows.filter((r) => r.rank > 0).map((r) => r.rank), [
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8,
      9,
      10,
    ], list.heading);
  }
});

Deno.test('the live page: the crowned row is the champion, the numbers are the ranks', () => {
  const [heavy, , , , , , , juniorWelter] = parseRankings(live);
  assertEquals(heavy.heading, 'Heavyweight (+200lbs/+91kg)');
  deepStrictEqual(heavy.rows.slice(0, 2), [
    { rank: 0, name: 'Oleksandr Usyk' },
    { rank: 1, name: 'Daniel Dubois' },
  ]);
  assertEquals(juniorWelter.lbs, 140);
});

Deno.test('the live page: a title the board writes "OPEN (…)" is vacant, with no champion', () => {
  const champions = parseRankings(live).map((
    l,
  ) => [l.lbs, l.rows.find((r) => r.rank === 0)?.name ?? null]);
  deepStrictEqual(champions, [
    [null, 'Oleksandr Usyk'],
    [200, 'Jai Opetaia'],
    [175, 'Dmitry Bivol'],
    [168, 'Saul Alvarez'],
    [160, null],
    [154, null],
    [147, null],
    [140, 'Shakur Stevenson'],
    [135, null],
    [130, "O'Shaquie Foster"],
    [126, null],
    [122, 'Naoya Inoue'],
    [118, null],
    [115, null],
    [112, null],
    [108, null],
    [105, null],
  ]);
});

Deno.test('a class heading written another way throws, never drops the class', () => {
  for (
    const heading of [
      'FLYweight (112 lb/51kg)',
      'FLYweight (112lbs./51kg)',
      'FLYweight (51kg)',
      '<span>FLYweight</span> (112lb)',
    ]
  ) {
    throws(() => parseRankings(changed('FLYweight (112lbs/51kg)', heading)), /TBRB/, heading);
  }
  // A tag inside a heading that still gives the limit is read as before.
  deepStrictEqual(
    parseRankings(changed('FLYweight (112lbs/51kg)', '<span>FLYweight</span> (112lbs/51kg)')).map((
      l,
    ) => l.lbs),
    LIMITS,
  );
});

Deno.test('a class missing from the page, or a table under no class heading, throws', () => {
  const fly =
    /<h2 class="elementor-heading-title elementor-size-default">FLYweight[\s\S]*?<\/table>/;
  throws(() => parseRankings(changed(fly, '')), /missing 112/);
  throws(
    () => parseRankings(changed('FLYweight (112lbs/51kg)</h2>', '</h2>')),
    /no class heading|no limit/,
  );
  throws(
    () =>
      parseRankings(page(`${table([['*', 'A'], ['1', 'B']])}<h2>News</h2>${table([['1', 'C']])}`)),
    /no class heading \("News"\)/,
  );
  throws(() => parseRankings(page(table([['1', 'A']]) + table([['1', 'B']]))), /2 tables/);
  throws(() => parseRankings(page('<p>soon</p>')), /0 tables under Class 112/);
});

Deno.test('a page with no class headings and no tables gives no lists', () => {
  deepStrictEqual(parseRankings('<html><body><h2>Maintenance</h2></body></html>'), []);
  deepStrictEqual(parseRankings('<h2>Rankings &raquo; back soon &copy; TBRB</h2>'), []);
  // A heading that names no weight is only looked at, whatever its entities.
  deepStrictEqual(
    parseRankings(
      changed(
        '<h2 class="elementor-heading-title elementor-size-default">Heavyweight',
        '<h2>News &raquo; &copy;</h2><h2 class="elementor-heading-title elementor-size-default">Heavyweight',
      ),
    ).map((l) => l.lbs),
    LIMITS,
  );
  throws(
    () => parseRankings(changed('FLYweight (112lbs/51kg)', 'FLYweight &frac12; (112lbs/51kg)')),
    /entity .* &frac12;/,
  );
});

Deno.test('every row is read: a second tbody, a row with no closing tag', () => {
  const twoBodies = table([['*', 'A'], ['1', 'B']]).replace(
    `<tr class="row-3">`,
    `</tbody><tbody><tr class="row-3">`,
  );
  deepStrictEqual(flyRows(page(twoBodies)).map((r) => r.name), ['A', 'B']);
  const unclosed = table([['*', 'A'], ['1', 'B'], ['2', 'C']]).replaceAll('</tr>', '');
  deepStrictEqual(flyRows(page(unclosed)), [
    { rank: 0, name: 'A' },
    { rank: 1, name: 'B' },
    { rank: 2, name: 'C' },
  ]);
});

Deno.test('a vacant title stores no champion; the ranks below it stand', () => {
  for (
    const vacant of [
      ['*', 'Vacant'],
      ['*', 'VACANT*'],
      ['*', 'Vacant Title'],
      ['*', ''],
      [
        '',
        'Vacant',
      ],
      ['*', 'OPEN (since Naoya Inoue abdicated 1/16/2023)'],
      ['*', 'Open'],
    ]
  ) {
    deepStrictEqual(flyRows(page([vacant as [string, string], ['1', 'A B']])), [{
      rank: 1,
      name: 'A B',
    }]);
  }
  deepStrictEqual(flyRows(page([['1', 'A B']])), [{ rank: 1, name: 'A B' }]);
  throws(() => parseRankings(page([['*', 'A'], ['1', 'Vacant']])), /rank 1 .* is "Vacant"/);
  throws(() => parseRankings(page([['*', 'A'], ['1', 'OPEN (x)']])), /rank 1 .* is "OPEN \(x\)"/);
});

Deno.test('a name is read as a person reads it: entities decoded, spaces collapsed', () => {
  deepStrictEqual(
    flyRows(page([
      ['*', ' Jesse  &#8216;Bam&#8217; Rodriguez '],
      ['1', 'Jos&eacute; Ram&iacute;rez &ndash; Ma&ntilde;o'],
      ['2', 'Bj&oslash;rn &rsquo;O&rsquo; &amp; Co'],
      ['3', 'Not &amp;#8217; twice'],
      ['4', 'Nor &#038;eacute; &#38;amp; &#x26;rsquo; &amp;eacute; &#038; twice'],
    ])).map((r) => r.name),
    [
      'Jesse ‘Bam’ Rodriguez',
      'José Ramírez – Maño',
      'Bjørn ’O’ & Co',
      'Not &#8217; twice',
      'Nor &eacute; &amp; &rsquo; &eacute; & twice',
    ],
  );
  throws(
    () => parseRankings(page([['*', 'A'], ['1', 'Jos&eacute Ramirez']])),
    /no semicolon: &eacute/,
  );
  throws(() => parseRankings(page([['*', 'A'], ['1', 'B &frac12;']])), /entity .* &frac12;/);
});

Deno.test('anything else the parse does not understand stores nothing: it throws', () => {
  const p = (rows: Rows) => () => parseRankings(page(rows));
  throws(p([['*', 'A'], ['one', 'B']]), /no rank/);
  throws(p([['*', 'A'], ['=2', 'B']]), /no rank/);
  throws(p([['1', 'A'], ['2', 'A']]), /A twice/);
  throws(p([['1', 'A'], ['2', 'B'], ['5', 'C']]), /do not run in order: 1, 2, 5/);
  // After a tie a list skips or runs on, one or the other throughout (D181, D191).
  throws(p([['1', 'A'], ['3', 'B'], ['3', 'C']]), /do not run in order: 1, 3, 3/);
  throws(
    p([['1', 'A'], ['1', 'B'], ['2', 'C'], ['4', 'D']]),
    /do not run in order: 1, 1, 2, 4/,
  );
  throws(
    p([['1', 'A'], ['2', 'B'], ['2', 'C'], ['3', 'D'], ['5', 'E']]),
    /do not run in order: 1, 2, 2, 3, 5/,
  );
  throws(p([['2', 'A']]), /do not run in order: 2/);
  throws(p([['1', 'A'], ['*', 'B']]), /do not run in order/);
  throws(p([['1', '']]), /no name/);
  throws(p([]), /empty list/);
  throws(
    () =>
      parseRankings(
        page([['1', 'A']]).replace('Class 108weight (108lbs', 'Class 112weight (112lbs'),
      ),
    /two lists/,
  );
});

Deno.test('two fighters the board ranks equal share the rank; the next one skips it or runs on', () => {
  deepStrictEqual(
    flyRows(page([['*', 'C'], ['1', 'A'], ['2', 'B'], ['2', 'D'], ['4', 'E']])),
    [
      { rank: 0, name: 'C' },
      { rank: 1, name: 'A' },
      { rank: 2, name: 'B' },
      { rank: 2, name: 'D' },
      { rank: 4, name: 'E' },
    ],
  );
  deepStrictEqual(flyRows(page([['1', 'A'], ['1', 'B'], ['1', 'D']])).map((r) => r.rank), [
    1,
    1,
    1,
  ]);
  // Or the next one runs on, as the board's text archive often writes it (D191).
  deepStrictEqual(
    flyRows(page([['1', 'A'], ['1', 'B'], ['2', 'D'], ['3', 'E'], ['3', 'F'], ['4', 'G']])).map((
      r,
    ) => r.rank),
    [1, 1, 2, 3, 3, 4],
  );
});

// archive.org captures of the board's page (task 13), which the history tool
// is handed pasted or fetched. The 2024 one is the page as archive.org shows
// it, its toolbar and rewritten links included.
Deno.test('an archive.org capture of the page parses as the live page does', () => {
  const june = parseRankings(Deno.readTextFileSync(new URL('archive-2024-06-14.html', FIXTURES)));
  deepStrictEqual(june.map((l) => l.lbs), LIMITS);
  deepStrictEqual(june[0].rows.slice(0, 2), [
    { rank: 0, name: 'Oleksandr Usyk' },
    { rank: 1, name: 'Tyson Fury' },
  ]);
});

Deno.test('the capture of January 2023: its tie is read, its misprinted list throws', () => {
  // Cruiserweight's 5, 5, 7 is a tie and passes; Junior Welterweight's
  // 1 … 5, 7, 8, 9, 9, 10 is the board's misprint (its "last week" column
  // runs 6 … 10) and stops the page.
  throws(
    () => parseRankings(Deno.readTextFileSync(new URL('archive-2023-01-24.html', FIXTURES))),
    /ranks under JUNIOR WELTERweight \(140lbs\/63\.5kg\) do not run in order: 1, 2, 3, 4, 5, 7, 8, 9, 9, 10/,
  );
});
