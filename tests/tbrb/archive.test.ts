// The board's own text archive (tasks/tbrb-text-archive.md, D190): the page
// cut into its months, and a month's text read into lists. Tier 1: pure. The
// saved page is tbrb.org/rankings-archive as fetched on 2026-12-01; the cases
// it does not show are small months built below.
import { deepStrictEqual, strictEqual as assertEquals, throws } from 'node:assert/strict';
import { archiveDate, parseArchiveMonth, splitArchive } from '../../server/tbrb/archive.ts';

const page = Deno.readTextFileSync(
  new URL('../fixtures/tbrb/rankings-archive-2026-12-01.html', import.meta.url),
);
const months = splitArchive(page);
const month = (title: string) => months.find((m) => m.title === title)!;
const read = (title: string) => parseArchiveMonth(month(title).text);

// A month in the archive's text with all seventeen classes, each a champion
// and one ranked fighter, and Flyweight's lines as given.
const NAMES = [
  'Heavyweight',
  'Cruiserweight',
  'Light Heavyweight',
  'Super Middleweight',
  'Middleweight',
  'Jr. Middleweight',
  'Welterweight',
  'Junior Welterweight',
  'Lightweight',
  'Junior Lightweight',
  'Featherweight',
  'Junior Featherweight',
  'Bantamweight',
  'Junior Bantamweight',
  'Flyweight',
  'Junior Flyweight',
  'Strawweight',
];
const built = (fly: string[]) =>
  NAMES.map((n) =>
    n === 'Flyweight' ? ['Flyweight', ...fly].join('\n') : `${n}\nChampion: C ${n}\n1. A ${n}`
  ).join('\n');
const flyRows = (fly: string[]) => parseArchiveMonth(built(fly)).find((l) => l.lbs === 112)!.rows;

Deno.test('the archive page is cut into its 133 months, each with its day', () => {
  assertEquals(months.length, 133);
  deepStrictEqual([months[0].title, months[0].date], ['9 October 2023', '2023-10-09']);
  deepStrictEqual(
    [months.at(-1)!.title, months.at(-1)!.date],
    ['11 October 2012 (Inaugural Rankings)', '2012-10-11'],
  );
  // The month the board titled "March" (2014) gives no day; Erez types one.
  assertEquals(month('March').date, null);
  assertEquals(archiveDate('31 February 2020'), null);
  assertEquals(archiveDate('Toggle'), null);
});

Deno.test('a month reads into the board’s seventeen lists, by limit', () => {
  const october = read('9 October 2023');
  deepStrictEqual(october.map((l) => l.lbs), [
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
  ]);
  deepStrictEqual(october[0].rows.slice(0, 2), [
    { rank: 0, name: 'Oleksandr Usyk' },
    { rank: 1, name: 'Tyson Fury' },
  ]);
  // "Championship: Open" is a vacant title: no champion stored.
  deepStrictEqual(october.find((l) => l.lbs === 160)!.rows[0], { rank: 1, name: 'Carlos Adames' });
  assertEquals(october.find((l) => l.lbs === 154)!.heading, 'Jr. Middleweight');
});

Deno.test('a month written as numbered lists is numbered as a browser shows them', () => {
  // "1 Errol Spence Jr." then a list starting at 2: no tie at the top.
  for (const title of ['9 January 2023', '12 December 2022', '14 November 2022']) {
    deepStrictEqual(
      read(title).find((l) => l.lbs === 147)!.rows.slice(0, 3),
      [
        { rank: 1, name: 'Errol Spence Jr.' },
        { rank: 2, name: 'Terence Crawford' },
        { rank: 3, name: 'Yordenis Ugas' },
      ],
      title,
    );
  }
  assertEquals(read('9 January 2023')[0].rows[1].name, 'Tyson Fury');
  // A list starting at 5, after four ranks written as lines.
  deepStrictEqual(
    read('11 April 2022').find((l) => l.lbs === 108)!.rows.filter((r) => r.rank > 0).map((r) =>
      r.rank
    ),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  );
  // October 2022's two misprints corrected, its welterweights read 1 … 10.
  const october = month('10 October 2022').text
    .replace(/^Middleweight Champion$/m, 'Middleweight')
    .replace(/^10\. Donnie Nietes \*$/m, '10. Donnie Nietes');
  deepStrictEqual(
    parseArchiveMonth(october).find((l) => l.lbs === 147)!.rows.filter((r) => r.rank > 0).map((
      r,
    ) => r.rank),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  );
});

Deno.test('a tie the archive writes running on is read as printed', () => {
  for (
    const [title, lbs] of [['8 May 2023', 118], ['10 April 2023', 118], ['11 June 2019', null]]
  ) {
    deepStrictEqual(
      read(title as string).find((l) => l.lbs === lbs)!.rows.filter((r) => r.rank > 0).map((r) =>
        r.rank
      ),
      [1, 2, 3, 4, 5, 5, 6, 7, 8, 9],
      title as string,
    );
  }
});

Deno.test('115 of the 133 months read as the board wrote them', () => {
  const readable = months.filter((m) => {
    try {
      parseArchiveMonth(m.text);
      return true;
    } catch {
      return false;
    }
  });
  assertEquals(readable.length, 115);
});

Deno.test('a month the board misprinted is refused with the line, and reads once corrected', () => {
  throws(() => read('11 February 2020'), /line 1, "eavyweight": comes before any class/);
  throws(() => read('8 November 2016'), /"Cesar Juarez bumped out": not a class/);
  throws(() => read('10 November 2020'), /"Junto Nakatani \*" is not a name/);
  throws(() => read('8 August 2017'), /"Junior Lightweight": a class twice/);
  throws(() => read('8 July 2014'), /the month has no classes/);
  throws(() => read('13 October 2015'), /do not run in order: 1, 2, 3, 4, 5, 4, 7/);
  // Erez's correction in the box is what is read.
  const fixed = month('11 February 2020').text.replace(/^eavyweight$/m, 'Heavyweight');
  assertEquals(parseArchiveMonth(fixed).length, 17);
});

Deno.test('the ways the archive writes a rank and a champion', () => {
  deepStrictEqual(
    flyRows([
      'Champion Adonis Stevenson',
      '1. Andre Ward',
      '2 Murat Gassiev',
      '3: Thomas Oosthuizen',
      '4.Tomasz Adamek',
      '5. Gary Russell, Jr.',
      '6. Tepparith Kokeitgym (Singwancha)',
      '7. O’Shaquie Foster',
    ]),
    [
      { rank: 0, name: 'Adonis Stevenson' },
      { rank: 1, name: 'Andre Ward' },
      { rank: 2, name: 'Murat Gassiev' },
      { rank: 3, name: 'Thomas Oosthuizen' },
      { rank: 4, name: 'Tomasz Adamek' },
      { rank: 5, name: 'Gary Russell, Jr.' },
      { rank: 6, name: 'Tepparith Kokeitgym (Singwancha)' },
      { rank: 7, name: 'O’Shaquie Foster' },
    ],
  );
  for (
    const vacant of ['Championship: Open', 'Champion: Vacant', 'champion: open', 'CHAMPION OPEN']
  ) {
    deepStrictEqual(flyRows([vacant, '1. A B']), [{ rank: 1, name: 'A B' }]);
  }
  // Class names in any case, "Jr." or "Junior".
  assertEquals(parseArchiveMonth(built(['1. A']).toUpperCase()).length, 17);
});

Deno.test('anything else in a month refuses it', () => {
  const p = (fly: string[]) => () => parseArchiveMonth(built(fly));
  throws(p(['1. A', 'Champion: B']), /a champion after the class's list has begun/);
  // A champion line is a name or a vacancy, nothing half-way (D190).
  for (
    const line of ['Champion: Open Saul Alvarez', 'Champion:', 'Champion', 'Championship: A B']
  ) {
    throws(p([line, '1. A']), /not a class, a champion or a rank|neither a champion/, line);
  }
  throws(p(['Vacant', '1. A']), /"Vacant": not a class, a champion or a rank/);
  throws(p(['0. A', '1. B']), /"0. A": not a class, a champion or a rank/);
  throws(p(['Champion: A', 'Champion: B']), /a champion after/);
  throws(p(['1. A', '1. A']), /A twice under Flyweight/);
  throws(p(['1. A', 'a note']), /"a note": not a class, a champion or a rank/);
  throws(p(['1. 10th']), /not a class, a champion or a rank|is not a name/);
  throws(p(['2. A']), /do not run in order: 2/);
  throws(p([]), /an empty list under Flyweight/);
  throws(() => parseArchiveMonth('1. A'), /line 1, "1. A": comes before any class/);
  throws(() => parseArchiveMonth(''), /the month has no classes/);
  throws(
    () => parseArchiveMonth(built(['1. A']).replace(/Strawweight[\s\S]*$/, '')),
    /missing 105/,
  );
});
