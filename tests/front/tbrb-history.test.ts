// The history tool's page (task 13): the date an archive.org address gives,
// what the page says a filing would do and did, the filings by month, and
// the months of the board's text archive (D190). Its template is not
// tested (SPEC Testing); it is checked in the browser. The reports are as
// POST /api/tbrb/snapshots(/preview) answers them.
import { deepStrictEqual, strictEqual as assertEquals } from 'node:assert/strict';
import type { ArchiveMonthView, FileReport, TbrbFiling } from '../../front/api.ts';
import { archiveFiled, archiveLabel, archiveSummary } from '../../front/tbrb-archive.ts';
import {
  covered,
  filedHeading,
  filingMonths,
  filingText,
  monthText,
  storedText,
} from '../../front/tbrb-filings.ts';
import { captureDate, dateFromAddress, dateOnSwitch } from '../../front/tbrb-dates.ts';
import { changes, classText, filedText, previewText } from '../../front/tbrb-preview.ts';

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
  const none = { date: '', dateFilled: false };
  const suggested = { date: '2024-06-14', dateFilled: true };
  deepStrictEqual(dateFromAddress(none, capture), suggested);
  // Another capture moves a suggested date; an address with no day takes it away.
  deepStrictEqual(
    dateFromAddress(suggested, capture.replace('20240614', '20230718')),
    { date: '2023-07-18', dateFilled: true },
  );
  deepStrictEqual(dateFromAddress(suggested, 'https://tbrb.org/rankings'), none);
  // A typed date is never overwritten; one emptied is no longer typed.
  deepStrictEqual(dateFromAddress({ date: '2024-05-01', dateFilled: false }, capture), {});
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
  edited: 0,
  filed_at: '2026-12-01T12:00:00.000Z',
  ...over,
});

Deno.test('the filings are shown month by month from January 2023 to this month', () => {
  const months = filingMonths(
    [filing('2023-07-18'), filing('2023-07-30', { id: 2 }), filing('2024-04-11', { id: 3 })],
    [],
    '2024-05-02',
  );
  assertEquals(months.length, 17);
  deepStrictEqual(months[0], { month: '2023-01', filings: [], stored: [] });
  deepStrictEqual(months[6].filings.map((f) => f.snapshot_date), ['2023-07-18', '2023-07-30']);
  assertEquals(months.at(-1)!.month, '2024-05');
  assertEquals(months.filter((m) => m.filings.length > 0).length, 2);
  // A filing before 2023 opens the list at its month.
  assertEquals(filingMonths([filing('2022-11-02')], [], '2023-01-31')[0].month, '2022-11');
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
  assertEquals(filedHeading(filingMonths([], [], '2026-12-01')), '0 of 48 months since Jan 2023');
  assertEquals(
    filedHeading(
      filingMonths([filing('2023-07-18'), filing('2024-04-11', { id: 2 })], [], '2026-12-01'),
    ),
    '2 of 48 months since Jan 2023',
  );
  // A filing before 2023: the heading starts where the list does.
  assertEquals(
    filedHeading(filingMonths([filing('2022-11-02')], [], '2023-01-31')),
    '1 of 3 months since Nov 2022',
  );
});

Deno.test('a filing of a month Erez corrected says so', () => {
  assertEquals(
    filingText(filing('2013-07-09', { edited: 1, source: 'https://tbrb.org/rankings-archive' })),
    '17 lists stored, 85 bout ranks changed · corrected by you',
  );
});

const ARCHIVE = 'https://tbrb.org/rankings-archive';
const month = (title: string, date: string | null, error: string | null = null) =>
  ({
    title,
    date,
    text: 'Heavyweight',
    error,
    source: `${ARCHIVE}#${encodeURIComponent(title)}`,
  }) as ArchiveMonthView;

Deno.test('each archive month says whether it is filed, needs correcting, or gives no day', () => {
  const october = month('9 October 2023', '2023-10-09');
  const september = month('11 September 2023', '2023-09-11', 'TBRB: …');
  const august = month('14 August 2023', '2023-08-14', 'TBRB: …');
  const march = month('March', null);
  const filings = [
    filing('2023-10-09', { source: october.source }),
    // A capture filed on a month's day is not that month.
    filing('2023-09-11', { id: 2, source: 'https://web.archive.org/web/x' }),
    // A corrected month, and "March" under the day Erez typed, are filed.
    filing('2023-08-14', { id: 3, source: august.source, edited: 1 }),
    filing('2014-03-11', { id: 4, source: march.source }),
  ];
  assertEquals(archiveFiled(october, filings), true);
  assertEquals(archiveFiled(september, filings), false);
  assertEquals(archiveFiled(march, filings), true);
  assertEquals(archiveLabel(october, filings), '9 October 2023 · filed');
  assertEquals(archiveLabel(september, filings), '11 September 2023 · needs correcting');
  assertEquals(archiveLabel(august, filings), '14 August 2023 · filed');
  assertEquals(archiveLabel(march, filings), 'March · filed · no day given');
  assertEquals(archiveLabel(march, null), 'March · no day given');
  assertEquals(
    archiveSummary([october, september, august, march], filings),
    '3 of 4 months filed; 1 need correcting before they can be.',
  );
});

Deno.test('a filled-in day follows a change of source; a typed one stays', () => {
  const capture = 'https://web.archive.org/web/20240614112236/https://tbrb.org/rankings';
  const fromMonth = { date: '2022-12-12', dateFilled: true };
  deepStrictEqual(dateOnSwitch(fromMonth, { source: 'url', url: capture }), {
    date: '2024-06-14',
    dateFilled: true,
  });
  deepStrictEqual(dateOnSwitch(fromMonth, { source: 'url', url: '' }), {
    date: '',
    dateFilled: false,
  });
  deepStrictEqual(dateOnSwitch(fromMonth, { source: 'html' }), { date: '', dateFilled: false });
  deepStrictEqual(
    dateOnSwitch({ date: '2024-06-14', dateFilled: true }, {
      source: 'archive',
      monthDate: '2022-12-12',
    }),
    fromMonth,
  );
  deepStrictEqual(dateOnSwitch(fromMonth, { source: 'archive', monthDate: null }), {
    date: '',
    dateFilled: false,
  });
  // A typed date stays whatever the source.
  const typed = { date: '2023-03-01', dateFilled: false };
  for (
    const to of [
      { source: 'url' as const, url: capture },
      { source: 'html' as const },
      { source: 'archive' as const, monthDate: '2022-12-12' },
    ]
  ) {
    deepStrictEqual(dateOnSwitch(typed, to), {});
  }
});

Deno.test('a month whose lists were stored with no filing shows those days and counts', () => {
  const stored = [
    { snapshot_date: '2023-07-18', classes: 17 },
    { snapshot_date: '2026-11-28', classes: 17 },
    { snapshot_date: '2026-12-01', classes: 3 },
  ];
  const months = filingMonths([filing('2023-07-18')], stored, '2026-12-02');
  const at = (month: string) => months.find((m) => m.month === month)!;
  // A day a page was filed under shows the filing only.
  deepStrictEqual(at('2023-07').stored, []);
  deepStrictEqual(at('2026-11').stored, [{ snapshot_date: '2026-11-28', classes: 17 }]);
  assertEquals(covered(at('2026-11')), true);
  assertEquals(covered(at('2026-12')), true);
  assertEquals(covered(at('2026-10')), false);
  assertEquals(filedHeading(months), '3 of 48 months since Jan 2023');
  assertEquals(storedText(stored[2]), '3 lists stored, not through this page');
  // A day stored before 2023 opens the list at its month, as a filing does.
  const early = filingMonths([], [{ snapshot_date: '2022-11-05', classes: 17 }], '2023-01-31');
  assertEquals(early[0].month, '2022-11');
  assertEquals(filedHeading(early), '1 of 3 months since Nov 2022');
  assertEquals(filingMonths([], [], '2023-01-31')[0].month, '2023-01');
});
