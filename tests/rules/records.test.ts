// Tier 1: how a result moves both records, SPEC Scoring §6.
import { deepStrictEqual, strictEqual as assertEquals, throws } from 'node:assert/strict';
import {
  applyDelta,
  type FightRecord,
  isNoChange,
  mergedRecord,
  recordChange,
  recordDelta,
  reverseDelta,
} from '../../server/rules/records.ts';

const rec = (won = 0, lost = 0, draws = 0, nc = 0, kos = 0): FightRecord => ({
  won,
  lost,
  draws,
  nc,
  kos,
});

Deno.test('§6: KO and TKO — winner won+1 kos+1, loser lost+1', () => {
  for (const decision_type of ['KO', 'TKO'] as const) {
    deepStrictEqual(recordDelta({ decision_type, winner: 'A' }), {
      a: rec(1, 0, 0, 0, 1),
      b: rec(0, 1),
    }, decision_type);
    deepStrictEqual(recordDelta({ decision_type, winner: 'B' }), {
      a: rec(0, 1),
      b: rec(1, 0, 0, 0, 1),
    }, decision_type);
  }
});

Deno.test('§6: other wins — won+1 / lost+1, no knockout', () => {
  for (const decision_type of ['UD', 'MD', 'SD', 'DEC', 'TD', 'DQ'] as const) {
    deepStrictEqual(recordDelta({ decision_type, winner: 'B' }), {
      a: rec(0, 1),
      b: rec(1),
    }, decision_type);
  }
});

Deno.test('§6: draws — both draws+1', () => {
  for (const decision_type of ['MT', 'T', 'D'] as const) {
    deepStrictEqual(recordDelta({ decision_type, winner: 'draw' }), {
      a: rec(0, 0, 1),
      b: rec(0, 0, 1),
    }, decision_type);
  }
});

Deno.test('§6: NC is not counted — neither record moves', () => {
  deepStrictEqual(recordDelta({ decision_type: 'NC', winner: 'none' }), {
    a: rec(0, 0, 0, 0),
    b: rec(0, 0, 0, 0),
  });
  // Changing a finalised NC to a win counts only the win, and back takes only it off.
  deepStrictEqual(
    recordChange({ decision_type: 'NC', winner: 'none' }, { decision_type: 'UD', winner: 'A' }),
    { a: rec(1, 0, 0), b: rec(0, 1, 0) },
  );
  deepStrictEqual(
    recordChange({ decision_type: 'UD', winner: 'A' }, { decision_type: 'NC', winner: 'none' }),
    { a: rec(-1, 0, 0), b: rec(0, -1, 0) },
  );
});

Deno.test('§6: a result that breaks §5 is refused, not guessed', () => {
  throws(() => recordDelta({ decision_type: 'UD', winner: 'draw' }));
  throws(() => recordDelta({ decision_type: 'D', winner: 'A' }));
});

Deno.test('§6: finalising counts the result once', () => {
  const ko = { decision_type: 'KO' as const, winner: 'A' as const };
  deepStrictEqual(recordChange(null, ko), recordDelta(ko));
  assertEquals(applyDelta(rec(20, 1, 0, 0, 15), recordChange(null, ko).a).kos, 16);
});

Deno.test('§6: re-saving a finalised bout does not double count', () => {
  const ud = { decision_type: 'UD' as const, winner: 'B' as const };
  assertEquals(isNoChange(recordChange(ud, ud)), true);
  deepStrictEqual(recordChange(ud, ud), { a: rec(), b: rec() });
});

Deno.test('§6: editing the result reverses the old and applies the new as one change', () => {
  // Scored a UD to A, then corrected to a TKO to B.
  const before = { decision_type: 'UD' as const, winner: 'A' as const };
  const after = { decision_type: 'TKO' as const, winner: 'B' as const };
  const change = recordChange(before, after);
  deepStrictEqual(change, { a: rec(-1, 1), b: rec(1, -1, 0, 0, 1) });

  const a = rec(10, 2), b = rec(8, 3, 1, 0, 4);
  const counted = {
    a: applyDelta(a, recordDelta(before).a),
    b: applyDelta(b, recordDelta(before).b),
  };
  deepStrictEqual(applyDelta(counted.a, change.a), applyDelta(a, recordDelta(after).a));
  deepStrictEqual(applyDelta(counted.b, change.b), applyDelta(b, recordDelta(after).b));
});

Deno.test('§6: reversing a result undoes it exactly', () => {
  const draw = recordDelta({ decision_type: 'MT', winner: 'draw' });
  const start = rec(5, 5, 5, 5, 5);
  deepStrictEqual(applyDelta(applyDelta(start, draw.a), reverseDelta(draw).a), start);
  deepStrictEqual(recordChange({ decision_type: 'MT', winner: 'draw' }, null), reverseDelta(draw));
});

// D178: one person entered twice; the copy that fought last already counts
// every fight of the other.
const career = (won: number, lost = 0, kos = 0): FightRecord => ({
  won,
  lost,
  draws: 0,
  nc: 0,
  kos,
});

Deno.test('a merge keeps the record of the copy that fought last, and adds nothing', () => {
  // Usyk as merged on 2026-11-28: the target fought last, so 24-0 (16), not 27-0.
  deepStrictEqual(
    mergedRecord({ record: career(24, 0, 16), lastFought: '2025-07-19' }, {
      record: career(23, 0, 14),
      lastFought: '2024-12-21',
    }),
    { record: career(24, 0, 16), from: 'target' },
  );
  // Gary Russell Jr.: the duplicate fought last, so its record.
  deepStrictEqual(
    mergedRecord({ record: career(31, 2, 18), lastFought: '2022-01-22' }, {
      record: career(32, 2, 19),
      lastFought: '2025-07-19',
    }),
    { record: career(32, 2, 19), from: 'duplicate' },
  );
});

Deno.test('a copy with no fight loses to one with a fight; with none, or one day, the target stands', () => {
  const fought = { record: career(5), lastFought: '2024-01-01' };
  const never = { record: career(9), lastFought: null };
  deepStrictEqual(mergedRecord(never, fought), { record: career(5), from: 'duplicate' });
  deepStrictEqual(mergedRecord(fought, never), { record: career(5), from: 'target' });
  deepStrictEqual(mergedRecord(never, { record: career(1), lastFought: null }), {
    record: career(9),
    from: 'target',
  });
  deepStrictEqual(
    mergedRecord(fought, { record: career(6), lastFought: '2024-01-01' }),
    { record: career(5), from: 'target' },
  );
});
