// The board's own text archive in the history tool (D190): the months as
// GET /api/tbrb/archive gives them, each named in the month picker with
// whether it has been filed, needs correcting, or gives no day.
import type { ArchiveMonthView, TbrbFiling } from './api.ts';

// A month is filed when a filing came from it: the log keeps the month's
// own source, the archive's address with its title (D190), whatever day it
// was filed under, so "March" (2014), which gives no day, is marked too.
export function archiveFiled(month: ArchiveMonthView, filings: TbrbFiling[] | null): boolean {
  return (filings ?? []).some((f) => f.source === month.source);
}

// "9 October 2023 · filed", "11 February 2020 · needs correcting",
// "March · no day given".
export function archiveLabel(month: ArchiveMonthView, filings: TbrbFiling[] | null): string {
  const notes = [
    ...(archiveFiled(month, filings) ? ['filed'] : []),
    ...(month.error && !archiveFiled(month, filings) ? ['needs correcting'] : []),
    ...(month.date === null ? ['no day given'] : []),
  ];
  return [month.title, ...notes].join(' · ');
}

// "n of m months filed; k need correcting", a filed month counted filed
// whatever the board wrote.
export function archiveSummary(months: ArchiveMonthView[], filings: TbrbFiling[] | null): string {
  const filed = months.filter((m) => archiveFiled(m, filings)).length;
  const refused = months.filter((m) => m.error !== null && !archiveFiled(m, filings)).length;
  return `${filed} of ${months.length} months filed; ${refused} need correcting before they can be.`;
}
