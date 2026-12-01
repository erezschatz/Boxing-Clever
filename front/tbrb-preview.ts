// What the history tool says a filing would do and did (task 13, D183):
// a line per class and a sentence for the whole, from the answer of POST
// /api/tbrb/snapshots(/preview).
import type { FileReport } from './api.ts';
import { dateText } from './format.ts';

// Whether filing the page would change anything stored.
export function changes(report: FileReport): boolean {
  return report.classes.some((c) => c.stored || c.replaced || c.dropped);
}

// One class's line: what filing would do to it, then its champion.
export function classText(c: FileReport['classes'][number]): string {
  const what = c.stored
    ? c.replaced ? 'replaces this date’s list' : 'new'
    : c.replaced
    ? 'this date’s list goes; the same as the one before'
    : c.compared_with === null
    ? 'new'
    : `the same as ${dateText(c.compared_with)}`;
  const dropped = c.dropped ? `; the copy of ${dateText(c.dropped)} goes` : '';
  const champion = c.rows[0]?.rank === 0 ? `champion ${c.rows[0].name}` : 'title vacant';
  return `${what}${dropped} · ${champion}`;
}

// The preview's sentence: what filing would store, take away and change.
export function previewText(report: FileReport): string {
  const n = report.classes.length;
  if (!changes(report)) {
    return n === 1
      ? 'The list is the same as the one already standing on this date; filing it would change nothing.'
      : `All ${n} lists are the same as those already standing on this date; filing it would change nothing.`;
  }
  const rows = report.classes.flatMap((c) => c.rows);
  const unlinked = rows.filter((r) => r.fighter_id === null).length;
  return `${effects(report, 'would')} ${count(report.reread, 'bout rank')} would change. ` +
    `${unlinked} of ${rows.length} names link to no fighter.`;
}

// What filing did.
export function filedText(report: FileReport): string {
  return `Filed under ${dateText(report.date)}: ${effects(report, 'did')} ` +
    `${count(report.reread, 'bout rank')} changed.`;
}

// The lists stored, the lists of that date taken away and not replaced,
// the later copies gone, and the rest, which stand as they were.
function effects(report: FileReport, mood: 'would' | 'did'): string {
  const stored = report.classes.filter((c) => c.stored).length;
  const removed = report.classes.filter((c) => c.replaced && !c.stored).length;
  const dropped = report.classes.filter((c) => c.dropped).length;
  const same = report.classes.filter((c) => !c.stored && !c.replaced).length;
  const go = mood === 'would' ? 'would go' : 'gone';
  const parts = [
    `${count(stored, 'list')} ${mood === 'would' ? 'to store' : 'stored'}`,
    ...(removed > 0
      ? [`${count(removed, 'list')} of this date ${go}, the same as the one before`]
      : []),
    ...(dropped > 0 ? [`${count(dropped, 'later copy', 'later copies')} ${go}`] : []),
    ...(mood === 'would' && same > 0 ? [`${same} the same as the list before`] : []),
  ];
  return parts.join(', ') + ';';
}

function count(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}
