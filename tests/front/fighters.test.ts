// The fighters page's letters (task fighters-folded): every one starts
// folded, and a click opens or folds one at a time. Its template is not
// tested (SPEC Testing); it is checked in the browser.
import { deepStrictEqual } from 'node:assert/strict';
import { FightersPage } from '../../front/fighters-page.ts';

Deno.test('every letter starts folded; one opens and folds again on its own', () => {
  const page = new FightersPage();
  deepStrictEqual([...page.state.open], []);
  page.toggle('U');
  page.toggle('F');
  deepStrictEqual([...page.state.open].sort(), ['F', 'U']);
  page.toggle('U');
  deepStrictEqual([...page.state.open], ['F']);
});
