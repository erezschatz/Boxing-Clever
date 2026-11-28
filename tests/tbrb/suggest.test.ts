// The fighters a TBRB name may be, for the linking page (D173). Tier 1: pure.
// A suggestion is never a link (D14), so it may take a spelling written
// differently, but not a different man.
import { deepStrictEqual } from 'node:assert/strict';
import { type Candidate, suggestFighters } from '../../server/tbrb/suggest.ts';

let next = 0;
const f = (first_name: string, last_name: string): Candidate => ({
  id: ++next,
  first_name,
  last_name,
});
const ids = (name: string, fighters: Candidate[]) =>
  suggestFighters(name, fighters).map((s) => [s.fighter_id, s.exact]);

Deno.test('a name spelled differently is suggested; a different man is not', () => {
  const alexander = f('Alexander', 'Usyk');
  const olexandr = f('Olexandr', 'Usyk');
  const mariner = f('Jason', 'Mariner');
  deepStrictEqual(ids('Oleksandr Usyk', [alexander, olexandr, mariner]), [[olexandr.id, false], [
    alexander.id,
    false,
  ]]);
  deepStrictEqual(
    ids('Jose Miranda', [mariner, f('Jose', 'Mirando'), f('Josh', 'Miranda')]).length,
    2,
  );
  deepStrictEqual(ids('Jose Miranda', [mariner]), []);
  // Another first name altogether is another man, whatever the last name.
  deepStrictEqual(ids('Daniel Dubois', [f('Caroline', 'Dubois')]), []);
});

Deno.test('the exact name comes first, then the closest', () => {
  const close = f('Christian', 'Mbili');
  const exact = f('Christian', 'Mbilli');
  deepStrictEqual(ids('Christian Mbilli', [close, exact]), [[exact.id, true], [close.id, false]]);
});

Deno.test('case, accents and punctuation do not count', () => {
  for (
    const [board, first, last] of [
      ['Carlos Canizales', 'Carlos', 'Cañizales'],
      ['Subriel Matias', 'Subriel', 'Matías'],
      ["O'Shaquie Foster", 'O’Shaquie', 'Foster'],
      ['Lamont Roach, Jr.', 'Lamont', 'Roach Jr.'],
      ['CHRIS BILLAM-SMITH', 'Chris', 'Billam-Smith'],
    ]
  ) {
    const fighter = f(first, last);
    deepStrictEqual(ids(board, [fighter]), [[fighter.id, false]], board);
  }
});

Deno.test('a middle name on either side, an initial, a last name of several words', () => {
  const mikaelian = f('Noel', 'Mikaelian');
  deepStrictEqual(ids('Noel Gevor Mikaelyan', [mikaelian]), [[mikaelian.id, false]]);
  const tito = f('Jose Tito', 'Sanchez');
  deepStrictEqual(ids('Jose Sanchez', [tito]), [[tito.id, false]]);
  const initial = f('J.', 'Opetaia');
  deepStrictEqual(ids('Jai Opetaia', [initial]), [[initial.id, false]]);
  const hoya = f('Oscar', 'De La Hoya');
  deepStrictEqual(ids('Oscar De La Hoya', [hoya]), [[hoya.id, true]]);
  deepStrictEqual(ids('Oscar Hoya', [hoya]), []);
});

Deno.test('a name of one word suggests nothing', () => {
  deepStrictEqual(ids('Usyk', [f('Oleksandr', 'Usyk')]), []);
});
