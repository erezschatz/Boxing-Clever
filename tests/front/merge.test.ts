// The merge dialog's line on whose record the target ends with (D178). Its
// template is not tested (SPEC Testing); it is checked in the browser.
import { strictEqual as assertEquals } from 'node:assert/strict';
import type { MergePreview } from '../../front/api.ts';
import { whyThisRecord } from '../../front/merge-form.ts';

const record = { won: 1, lost: 0, draws: 0, nc: 0, kos: 0 };
const preview = (
  from: 'target' | 'duplicate',
  target: string | null,
  duplicate: string | null,
): MergePreview => ({
  duplicate: { id: 2, name: 'Olexandr Usyk', record, last_fought: duplicate },
  target: { id: 1, name: 'Oleksandr Usyk', before: record, after: record, last_fought: target },
  record_from: from,
  bouts: 0,
  finalised_bouts: 0,
  aliases: 0,
  tbrb_rows: 0,
  kept_results: 0,
});

Deno.test('the dialog says who fought last, and that nothing is added', () => {
  assertEquals(
    whyThisRecord(preview('target', '2025-07-19', '2024-12-21')),
    "Oleksandr Usyk fought last (19 Jul 2025), so that record already counts Olexandr Usyk's fights; nothing is added to it.",
  );
  assertEquals(
    whyThisRecord(preview('duplicate', null, '2024-12-21')),
    "Olexandr Usyk fought last (21 Dec 2024), so that record already counts Oleksandr Usyk's fights; nothing is added to it.",
  );
  assertEquals(
    whyThisRecord(preview('target', null, null)),
    "Neither has a fight counted in their record, so Oleksandr Usyk's record stays as it is.",
  );
  assertEquals(
    whyThisRecord(preview('target', '2024-05-18', '2024-05-18')),
    "Both last fought on 18 May 2024, so Oleksandr Usyk's record stays as it is; nothing is added to it.",
  );
});
