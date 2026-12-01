// The history tool's page (task 13): the date an archive.org address gives,
// and what the page says a filing would do and did. Its template is not
// tested (SPEC Testing); it is checked in the browser. The reports are as
// POST /api/tbrb/snapshots(/preview) answers them.
import { deepStrictEqual, strictEqual as assertEquals } from 'node:assert/strict';
import type { FileReport, TbrbFiling } from '../../front/api.ts';
import {
  captureDate,
  changes,
  classText,
  dateFromAddress,
  filedHeading,
  filedText,
  filingMonths,
  filingText,
  monthText,
  previewText,
} from '../../front/tbrb-history-page.ts';

type Filed = FileReport['classes'][number];
const cls = (over: Partial<Filed> = {}): Filed => ({
  weight_class_id: 18,
  heading: 'Heavyweight (+200lbs/+91kg)',
  stored: true,
  replaced: false,
  compared_with: null,
  dropped: null,
  rows: [
    { rank: 0, name: 'Oleksandr Usyk', fighter_id: 7 },
    { rank: 1, name: 'Tyson Fury', fighter_id: null },
  ],
  ...over,
});
const report = (classes: Filed[], reread = 0): FileReport => ({
  date: '2024-06-14',
  classes,
  reread,
});

Deno.test('an archive.org address gives the day the capture was taken', () => {
  assertEquals(
    captureDate('https://web.archive.org/web/20240614112236/https://tbrb.org/rankings'),
    '2024-06-14',
  );
  assertEquals(
    captureDate('web.archive.org/web/20230124id_/https://tbrb.org/rankings'),
    '2023-01-24',
  );
  // Any other address, or a day that is no day, gives none.
  assertEquals(captureDate('https://tbrb.org/mens-rankings'), null);
  assertEquals(captureDate('https://web.archive.org/web/20230231000000/https://tbrb.org/'), null);
  assertEquals(captureDate(''), null);
});

Deno.test('each class says what filing would do to it, and who holds the title', () => {
  assertEquals(classText(cls()), 'new · champion Oleksandr Usyk');
  assertEquals(
    classText(cls({ stored: false, compared_with: '2024-01-01' })),
    'the same as 1 Jan 2024 · champion Oleksandr Usyk',
  );
  assertEquals(
    classText(cls({ replaced: true, compared_with: '2024-01-01' })),
    'replaces this date’s list · champion Oleksandr Usyk',
  );
  assertEquals(
    classText(cls({ stored: false, replaced: true, compared_with: '2024-01-01' })),
    'this date’s list goes; the same as the one before · champion Oleksandr Usyk',
  );
  assertEquals(
    classText(cls({ dropped: '2026-11-28', rows: [{ rank: 1, name: 'A', fighter_id: null }] })),
    'new; the copy of 28 Nov 2026 goes · title vacant',
  );
});

Deno.test('the date follows the address until one is typed', () => {
  const capture = 'https://web.archive.org/web/20240614112236/https://tbrb.org/rankings';
  const none = { date: '', dateFromUrl: false };
  const suggested = { date: '2024-06-14', dateFromUrl: true };
  deepStrictEqual(dateFromAddress(none, capture), suggested);
  // Another capture moves a suggested date; an address with no day takes it away.
  deepStrictEqual(
    dateFromAddress(suggested, capture.replace('20240614', '20230718')),
    { date: '2023-07-18', dateFromUrl: true },
  );
  deepStrictEqual(dateFromAddress(suggested, 'https://tbrb.org/rankings'), none);
  // A typed date is never overwritten; one emptied is no longer typed.
  deepStrictEqual(dateFromAddress({ date: '2024-05-01', dateFromUrl: false }, capture), {});
  deepStrictEqual(dateFromAddress(none, capture), suggested);
});

Deno.test('the preview says what filing would store, take away and change', () => {
  const r = report([cls(), cls({ stored: false, compared_with: '2024-01-01' })], 85);
  assertEquals(changes(r), true);
  assertEquals(
    previewText(r),
    '1 list to store, 1 the same as the list before; 85 bout ranks would change. 2 of 4 names link to no fighter.',
  );
  assertEquals(previewText(report([cls()], 1)).includes('1 bout rank would change'), true);
  // Lists that only go are counted as going, not as the same.
  assertEquals(
    previewText(report([
      cls({ stored: false, replaced: true, compared_with: '2024-01-01' }),
      cls({ stored: false, compared_with: '2024-01-01', dropped: '2026-11-28' }),
    ])),
    '0 lists to store, 1 list of this date would go, the same as the one before, 1 later copy would go, 1 the same as the list before; 0 bout ranks would change. 2 of 4 names link to no fighter.',
  );
});

Deno.test('a page that would change nothing says so', () => {
  const r = report([cls({ stored: false, compared_with: '2024-06-14' })]);
  assertEquals(changes(r), false);
  assertEquals(
    previewText(r),
    'The list is the same as the one already standing on this date; filing it would change nothing.',
  );
  const two = report([r.classes[0], r.classes[0]]);
  assertEquals(
    previewText(two),
    'All 2 lists are the same as those already standing on this date; filing it would change nothing.',
  );
  // A list that only drops a later copy is a change.
  assertEquals(
    changes(report([cls({ stored: false, compared_with: '2024-01-01', dropped: '2026-11-28' })])),
    true,
  );
});

Deno.test('what filing did', () => {
  assertEquals(
    filedText(report([cls(), cls({ stored: false, compared_with: '2024-01-01' })], 85)),
    'Filed under 14 Jun 2024: 1 list stored; 85 bout ranks changed.',
  );
  assertEquals(
    filedText(report([cls({ dropped: '2026-11-28' }), cls({ dropped: '2026-11-28' })], 1)),
    'Filed under 14 Jun 2024: 2 lists stored, 2 later copies gone; 1 bout rank changed.',
  );
  assertEquals(
    filedText(report([cls({ stored: false, replaced: true, compared_with: '2024-01-01' })], 2)),
    'Filed under 14 Jun 2024: 0 lists stored, 1 list of this date gone, the same as the one before; 2 bout ranks changed.',
  );
});

const filing = (date: string, over: Partial<TbrbFiling> = {}): TbrbFiling => ({
  id: 1,
  snapshot_date: date,
  source: null,
  stored: 17,
  removed: 0,
  dropped: 0,
  reread: 85,
  filed_at: '2026-12-01T12:00:00.000Z',
  ...over,
});

Deno.test('the filings are shown month by month from January 2023 to this month', () => {
  const months = filingMonths(
    [filing('2023-07-18'), filing('2023-07-30', { id: 2 }), filing('2024-04-11', { id: 3 })],
    '2024-05-02',
  );
  assertEquals(months.length, 17);
  deepStrictEqual(months[0], { month: '2023-01', filings: [] });
  deepStrictEqual(months[6].filings.map((f) => f.snapshot_date), ['2023-07-18', '2023-07-30']);
  assertEquals(months.at(-1)!.month, '2024-05');
  assertEquals(months.filter((m) => m.filings.length > 0).length, 2);
  // A filing before 2023 opens the list at its month.
  assertEquals(filingMonths([filing('2022-11-02')], '2023-01-31')[0].month, '2022-11');
  assertEquals(monthText('2023-07'), 'Jul 2023');
});

Deno.test('a filing says what it did, or that it stored nothing', () => {
  assertEquals(filingText(filing('2023-07-18')), '17 lists stored, 85 bout ranks changed');
  assertEquals(
    filingText(filing('2023-07-18', { stored: 1, dropped: 2, reread: 1 })),
    '1 list stored, 2 later copies gone, 1 bout rank changed',
  );
  assertEquals(
    filingText(filing('2023-07-18', { stored: 0, removed: 1, reread: 0 })),
    '1 list of that date gone, 0 bout ranks changed',
  );
  assertEquals(
    filingText(filing('2023-07-18', { stored: 0, reread: 0 })),
    'the same as the lists before; nothing stored',
  );
});

Deno.test('the heading counts the months filed of those the list shows', () => {
  assertEquals(filedHeading(filingMonths([], '2026-12-01')), '0 of 48 months since Jan 2023');
  assertEquals(
    filedHeading(
      filingMonths([filing('2023-07-18'), filing('2024-04-11', { id: 2 })], '2026-12-01'),
    ),
    '2 of 48 months since Jan 2023',
  );
  // A filing before 2023: the heading starts where the list does.
  assertEquals(
    filedHeading(filingMonths([filing('2022-11-02')], '2023-01-31')),
    '1 of 3 months since Nov 2022',
  );
});
