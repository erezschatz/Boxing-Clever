// The TBRB names page (task 12): which names it lists where and in what
// order, and what it says. Its template is not tested (SPEC Testing); it is
// checked in the browser. The names are as GET /api/tbrb/names answers them.
import { deepStrictEqual, strictEqual as assertEquals } from 'node:assert/strict';
import type { Fighter, TbrbName, WeightClass } from '../../front/api.ts';
import {
  afterHide,
  afterLink,
  headText,
  hiddenNames,
  linkedText,
  standingText,
  toLink,
} from '../../front/tbrb-page.ts';

const name = (n: string, over: Partial<TbrbName> = {}): TbrbName => ({
  name: n,
  rows: 1,
  snapshot_date: '2026-11-28',
  weight_class_id: 18,
  rank: 3,
  hidden: false,
  suggestions: [],
  ...over,
});
const usyk = { id: 7, first_name: 'Oleksandr', last_name: 'Usyk', nickname: null } as Fighter;

Deno.test('names to link: those with a suggestion first, then by name; hidden ones apart', () => {
  const names = [
    name('Zurdo Ramirez'),
    name('Agit Kabayel'),
    name('Oleksandr Usyk', { suggestions: [{ fighter_id: 7, exact: true }] }),
    name('Moses Itauma', { hidden: true }),
    name('Ángel Ayala'),
  ];
  deepStrictEqual(toLink(names, '').map((n) => n.name), [
    'Oleksandr Usyk',
    'Agit Kabayel',
    'Ángel Ayala',
    'Zurdo Ramirez',
  ]);
  deepStrictEqual(hiddenNames(names, '').map((n) => n.name), ['Moses Itauma']);
});

Deno.test('the filter finds a name by any of its words, accents aside', () => {
  const names = [name('Ángel Ayala'), name('Agit Kabayel'), name('Moses Itauma', { hidden: true })];
  deepStrictEqual(toLink(names, 'angel').map((n) => n.name), ['Ángel Ayala']);
  deepStrictEqual(toLink(names, 'KAB').map((n) => n.name), ['Agit Kabayel']);
  deepStrictEqual(toLink(names, 'ayala agit'), []);
  deepStrictEqual(hiddenNames(names, 'itauma').map((n) => n.name), ['Moses Itauma']);
  deepStrictEqual(hiddenNames(names, 'ayala'), []);
});

Deno.test('a name says where it last stood', () => {
  const classes = new Map([[18, { id: 18, name: 'Heavyweight' } as WeightClass]]);
  assertEquals(
    standingText(name('A B', { rank: 0 }), classes),
    'Heavyweight · TBRB champion · 28 Nov 2026',
  );
  assertEquals(
    standingText(name('A B', { rank: 4 }), classes),
    'Heavyweight · TBRB #4 · 28 Nov 2026',
  );
});

Deno.test('the head counts what is left to link', () => {
  assertEquals(headText([]), 'No TBRB lists are stored yet.');
  assertEquals(
    headText([name('A B', { hidden: true })]),
    'Every name on the TBRB lists is linked or hidden.',
  );
  assertEquals(headText([name('A B')]), '1 name on the TBRB lists links to no fighter yet.');
  assertEquals(
    headText([name('A B'), name('C D'), name('E F', { hidden: true })]),
    '2 names on the TBRB lists link to no fighter yet.',
  );
});

Deno.test('a link says what it did', () => {
  assertEquals(
    linkedText({ name: 'Oleksandr Usyk', fighter_id: 7, rows: 1, reread: 1 }, usyk),
    '“Oleksandr Usyk” is now Oleksandr Usyk: 1 ranking, 1 bout’s rank read again.',
  );
  assertEquals(
    linkedText({ name: 'Olexandr Usyk', fighter_id: 7, rows: 12, reread: 0 }, usyk),
    '“Olexandr Usyk” is now Oleksandr Usyk: 12 rankings, no bout’s rank changed.',
  );
});

Deno.test('when the list cannot be read again, it is changed as the write changed it', () => {
  const names = [
    name('Agit Kabayel'),
    name('Oleksandr Usyk'),
    name('Moses Itauma', { hidden: true }),
  ];
  deepStrictEqual(afterLink(names, 'Oleksandr Usyk').map((n) => n.name), [
    'Agit Kabayel',
    'Moses Itauma',
  ]);
  deepStrictEqual(toLink(afterHide(names, 'Agit Kabayel', true), '').map((n) => n.name), [
    'Oleksandr Usyk',
  ]);
  deepStrictEqual(hiddenNames(afterHide(names, 'Moses Itauma', false), ''), []);
});
