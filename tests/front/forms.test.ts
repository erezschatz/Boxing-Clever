// The forms of task 08: what they make of what is typed (front/entry.ts),
// and what "End bout" sends, through the API as the page sends it. The
// dialogs' templates are not tested (SPEC Testing); they are checked in the
// browser.
import { deepStrictEqual, ok, strictEqual as assertEquals } from 'node:assert/strict';
import {
  changedFields,
  exactFighter,
  fieldsOnFound,
  fieldsUnfound,
  type FighterEntry,
  fighterFor,
  fillFromCards,
  findFighters,
  findVenues,
  listShown,
  namedFighters,
  newFighterLabel,
  patchForFound,
  pressEnters,
  readBoutWeight,
  readDetails,
  readJudge,
  readRecord,
  readWeight,
  RECORD_KEYS,
  renameProblem,
  resolveTyped,
  roundAsked,
  sideText,
  sideTyped,
  stepKey,
  stepped,
  steppedPoints,
  titlesOffClass,
  updatesForExisting,
  weightText,
  winnerAfter,
  winnerChoices,
  winnersFor,
} from '../../front/entry.ts';
import {
  afterDecision,
  entriesOf,
  type Entry,
  finalCard,
  lastTyped,
  reopenBody,
  stoppedRound,
} from '../../front/scorecard.ts';
import { choiceRow } from '../../front/dialog.ts';
import { holderChoices, holderOf } from '../../front/bout-titles.ts';
import { DecisionForm } from '../../front/decision-form.ts';
import type { BoutView, Fighter, Title } from '../../front/api.ts';
import { type Api, recordOf, testApi, usykFury } from '../helpers/api.ts';

Deno.test('a weight is typed in its unit and kept in pounds, as v1 kept it (D36)', () => {
  deepStrictEqual(readWeight('225.5', 'lbs'), { pounds: 225.5 });
  deepStrictEqual(readWeight('100', 'kg'), { pounds: 220.46 });
  deepStrictEqual(readWeight('9 5 3', 'st'), { pounds: 131.1875 }); // stones, pounds, ounces
  deepStrictEqual(readWeight('16', 'st'), { pounds: 224 });
  deepStrictEqual(readWeight('  ', 'lbs'), { pounds: null });
  // Kept to the hundredth it is shown back in, so saving an edit unchanged
  // changes nothing.
  deepStrictEqual(readWeight('225.555', 'lbs'), { pounds: 225.56 });
  deepStrictEqual(readWeight(weightText(225.56, 'lbs'), 'lbs'), { pounds: 225.56 });
  for (
    const [text, unit] of [['heavy', 'lbs'], ['-3', 'kg'], ['0', 'lbs'], ['9 x', 'st']] as const
  ) {
    ok('error' in readWeight(text, unit), `${text} ${unit}`);
  }
  // Stone is in whole stones: a decimal is pounds or kg typed with stone
  // chosen ("146.8" would be 2,055 lbs); a decimal pound or ounce still reads.
  for (const text of ['146.8', '10.5 3', '9.25']) ok('error' in readWeight(text, 'st'), text);
  deepStrictEqual(readWeight('9 .5', 'st'), { pounds: 126.5 });
  deepStrictEqual(readWeight('10 6 4.5', 'st'), { pounds: 146.28125 });
  assertEquals(weightText(131.1875, 'st'), '9 5 3');
  assertEquals(weightText(220.46, 'kg'), '100');
  assertEquals(weightText(225.5, 'lbs'), '225.5');
  assertEquals(weightText(null, null), '');
});

const fighter = (id: number, first: string, last: string, nickname: string | null = null) =>
  ({ id, first_name: first, last_name: last, nickname }) as Fighter;

Deno.test('a fighter is found by every word typed, in any order, accents ignored', () => {
  const all = [
    fighter(1, 'Saúl', 'Álvarez', 'Canelo'),
    fighter(2, 'Oleksandr', 'Usyk'),
    fighter(3, 'Tyson', 'Fury', 'The Gypsy King'),
    fighter(4, 'Mike', 'Tyson'),
  ];
  deepStrictEqual(findFighters(all, 'alv can').map((f) => f.id), [1]);
  deepStrictEqual(findFighters(all, 'USYK').map((f) => f.id), [2]);
  deepStrictEqual(findFighters(all, 'tyson').map((f) => f.id), [4, 3]); // shortest name first
  deepStrictEqual(findFighters(all, ''), []);
  deepStrictEqual(findFighters(all, 'tyson', 1).map((f) => f.id), [4]);
});

Deno.test('the cards fill a points decision until the user, or the bout, has chosen one (D41)', () => {
  const split = [{ a: 115, b: 113 }, { a: 113, b: 115 }, { a: 116, b: 112 }];
  deepStrictEqual(fillFromCards('UD', false, split), { decision_type: 'SD', winner: 'A' });
  // A decision picked by the user, or already on a finalised bout, is kept.
  assertEquals(fillFromCards('UD', true, split), null);
  // A generic DEC, a stoppage, a technical result and an NC are never filled.
  for (const code of ['DEC', 'KO', 'TKO', 'TD', 'T', 'NC'] as const) {
    assertEquals(fillFromCards(code, false, split), null, code);
  }
  assertEquals(fillFromCards('UD', false, [{ a: 115, b: null }, ...split.slice(1)]), null);
});

Deno.test('a name typed in full names its fighter without a click, unless two share it', () => {
  const all = [
    fighter(1, 'Saúl', 'Álvarez', 'Canelo'),
    fighter(3, 'Tyson', 'Fury', 'The Gypsy King'),
    fighter(5, 'Mike', 'Tyson'),
    fighter(6, 'Mike', 'Tyson'),
  ];
  assertEquals(exactFighter(all, 'tyson  fury')?.id, 3);
  assertEquals(exactFighter(all, 'Tyson "The Gypsy King" Fury')?.id, 3);
  assertEquals(exactFighter(all, 'saul canelo alvarez')?.id, 1); // no accents, no quotes
  assertEquals(exactFighter(all, 'Fury'), null); // part of one fighter's name is a search
  assertEquals(exactFighter(all, 'Mike Tyson'), null); // two of them: the user must pick
  assertEquals(exactFighter(all, ''), null);
});

Deno.test('a new fighter can be added before the name is known, or with what was typed', () => {
  assertEquals(newFighterLabel(''), '+ Fighter (new, or from your list)');
  assertEquals(newFighterLabel('   '), '+ Fighter (new, or from your list)');
  assertEquals(newFighterLabel(' Joe Nobody '), '+ Fighter "Joe Nobody"'); // found or added
});

Deno.test('the fighter form finds the fighter a typed name is, so none is added twice (D43)', () => {
  const all = [
    fighter(1, 'Oleksandr', 'Usyk'),
    fighter(5, 'Mike', 'Tyson'),
    fighter(6, 'Mike', 'Tyson'),
  ];
  deepStrictEqual(namedFighters(all, ' oleksandr', 'USYK ').map((f) => f.id), [1]);
  deepStrictEqual(namedFighters(all, 'Mike', 'Tyson').map((f) => f.id), [5, 6]); // the user picks
  deepStrictEqual(namedFighters(all, 'Joe', 'Nobody'), []); // new
});

Deno.test("saving the fighter form: someone's name takes them, never the other side, never a rename into them (D43)", () => {
  const all = [
    fighter(1, 'Oleksandr', 'Usyk'),
    fighter(5, 'Mike', 'Tyson'),
    fighter(6, 'Mike', 'Tyson'),
  ];
  deepStrictEqual(fighterFor(all, 'Oleksandr', 'Usyk', null, null), { use: all[0] });
  deepStrictEqual(fighterFor(all, 'Joe', 'Nobody', null, null), { add: true });
  // Side B, with Usyk already side A: his details must not be overwritten.
  deepStrictEqual(fighterFor(all, 'oleksandr', 'usyk', null, 1), {
    error: 'oleksandr usyk is already the other fighter',
  });
  deepStrictEqual(fighterFor(all, 'Mike', 'Tyson', null, null), {
    error: '2 fighters are called Mike Tyson; use one from the list above',
  });
  // Editing: keeping one's own name is fine; taking another's is refused.
  deepStrictEqual(fighterFor(all, 'Oleksandr', 'Usyk', 1, null), { add: true });
  deepStrictEqual(fighterFor(all, 'Oleksandr', 'Usyk', 5, null), {
    error: 'Oleksandr Usyk is already in your list; merge them on the fighters page instead',
  });
});

Deno.test("a weight typed before the name is read in the found fighter's unit, unless the unit was chosen (D43)", () => {
  const typed = (weight: string, unit: 'lbs' | 'kg' | 'st' = 'lbs') => ({
    nickname: '',
    colors: '',
    weight,
    unit,
  });
  // The form opened on lbs and was not touched; the fighter is kept in kg.
  deepStrictEqual(readDetails(typed('100'), false, 'kg'), {
    nickname: null,
    colors: null,
    weight: 220.46,
    weight_unit: 'kg',
  });
  // Kept in stone: "9 5 3" reads as stone.
  deepStrictEqual(readDetails(typed('9 5 3'), false, 'st'), {
    nickname: null,
    colors: null,
    weight: 131.1875,
    weight_unit: 'st',
  });
  // A unit chosen in the form wins.
  deepStrictEqual(readDetails(typed('100', 'lbs'), true, 'kg'), {
    nickname: null,
    colors: null,
    weight: 100,
    weight_unit: 'lbs',
  });
  // No weight: no unit either.
  deepStrictEqual(readDetails(typed('', 'kg'), true, 'lbs'), {
    nickname: null,
    colors: null,
    weight: null,
    weight_unit: null,
  });
});

Deno.test("a fighter found in the list keeps the record and takes tonight's details (D43)", async () => {
  const api = testApi();
  const { aId } = await usykFury(api); // Usyk: 225.5 lbs, Blue/Yellow, no nickname, 21-0-0
  const stored = (await api.call('GET', `/api/fighters/${aId}`)).json as Fighter;
  const before = recordOf(api.db, aId);
  const tonight = {
    nickname: 'The Cat',
    colors: 'White',
    weight: 226,
    weight_unit: 'lbs' as const,
  };
  const patch = updatesForExisting(stored, tonight);
  deepStrictEqual(patch, tonight); // all of it differs; never a record field
  const after = (await api.call('PATCH', `/api/fighters/${aId}`, patch)).json;
  assertEquals(after.weight, 226);
  assertEquals(after.colors, 'White');
  deepStrictEqual(recordOf(api.db, aId), before);
  // What was left empty keeps what is stored; the same values send nothing.
  deepStrictEqual(
    updatesForExisting(after, { nickname: null, colors: null, weight: null, weight_unit: null }),
    {},
  );
  deepStrictEqual(updatesForExisting(after, { ...tonight }), {});
  // A unit change alone is a change.
  deepStrictEqual(updatesForExisting(after, { ...tonight, weight_unit: 'kg' }), {
    weight: 226,
    weight_unit: 'kg',
  });
});

// The fighter form's boxes as Erez types them off the announcement: the
// details first, the name last.
const announced: FighterEntry = {
  first_name: 'Joe',
  last_name: '',
  nickname: '',
  colors: 'Gold and white',
  weight: '174.5',
  unit: 'lbs',
  won: '19',
  lost: '1',
  draws: '0',
  nc: '0',
  kos: '7',
};
const schmoe = {
  id: 7,
  first_name: 'Joe',
  last_name: 'Schmoe',
  nickname: 'Nobody',
  colors: 'Black',
  weight: 78.02, // 172 lbs, kept in kg
  weight_unit: 'kg',
  won: 18,
  lost: 1,
  draws: 0,
  nc: 0,
  kos: 6,
} as Fighter;

Deno.test("the record boxes read Won, KOs, Lost, Drawn, ND, as v1's form laid them out", () => {
  deepStrictEqual([...RECORD_KEYS], ['won', 'kos', 'lost', 'draws', 'nc']);
});

Deno.test('finding a fighter makes the form theirs and loses nothing typed (D44)', () => {
  const { fields, typedRecord } = fieldsOnFound(announced, false, schmoe);
  // Their name; tonight's details as typed; their unit, since none was chosen.
  assertEquals(fields.first_name, 'Joe');
  assertEquals(fields.last_name, 'Schmoe');
  assertEquals(fields.colors, 'Gold and white');
  assertEquals(fields.weight, '174.5');
  assertEquals(fields.nickname, ''); // empty keeps the stored one (D43)
  assertEquals(fields.unit, 'kg');
  // The record boxes are theirs; what was announced is kept beside them.
  deepStrictEqual([fields.won, fields.lost, fields.draws, fields.nc, fields.kos], [
    '18',
    '1',
    '0',
    '0',
    '6',
  ]);
  deepStrictEqual(typedRecord, { won: 19, lost: 1, draws: 0, nc: 0, kos: 7 });
  // A unit chosen in the form stays chosen.
  assertEquals(fieldsOnFound(announced, true, schmoe).fields.unit, 'lbs');
  // The same record, or none typed, is not offered back.
  const same = { ...announced, won: '18', kos: '6' };
  assertEquals(fieldsOnFound(same, false, schmoe).typedRecord, null);
  const none = { ...announced, won: '0', lost: '0', kos: '0' };
  assertEquals(fieldsOnFound(none, false, schmoe).typedRecord, null);
  // Not them: the name and record as typed, the details as they stand now.
  const back = fieldsUnfound({ ...fields, colors: 'Gold' }, announced);
  assertEquals(back.first_name, 'Joe');
  assertEquals(back.last_name, '');
  assertEquals(back.won, '19');
  assertEquals(back.kos, '7');
  assertEquals(back.colors, 'Gold');
});

Deno.test("saving a found fighter sends tonight's details, and the name and record only where corrected (D44)", async () => {
  const bound = fieldsOnFound(announced, false, schmoe).fields;
  // As found: the weight is read in their unit, the colours taken, the
  // empty nickname kept, the record untouched.
  deepStrictEqual(patchForFound(schmoe, bound, false), {
    patch: { colors: 'Gold and white', weight: 384.71, weight_unit: 'kg' },
  });
  // Nothing typed but the name: nothing to send.
  const blank = { ...bound, colors: '', weight: '' };
  deepStrictEqual(patchForFound(schmoe, blank, false), { patch: {} });
  // The record taken from the announcement is a correction, and goes.
  const corrected = { ...bound, won: '19', kos: '7' };
  deepStrictEqual(patchForFound(schmoe, corrected, false), {
    patch: { won: 19, kos: 7, colors: 'Gold and white', weight: 384.71, weight_unit: 'kg' },
  });
  // A name fixed in the boxes goes too; a bad record box is named.
  deepStrictEqual(patchForFound(schmoe, { ...blank, last_name: 'Schmo' }, false), {
    patch: { last_name: 'Schmo' },
  });
  deepStrictEqual(patchForFound(schmoe, { ...blank, won: 'x' }, false), {
    error: 'Won is a whole number',
  });
  deepStrictEqual(readRecord({ ...blank, nc: '' }), { error: 'ND is a whole number' });

  // Through the API: the patch applies, and the stored record moves only
  // when it was corrected.
  const api = testApi();
  const { aId } = await usykFury(api); // Usyk, 21-0-0
  const usyk = (await api.call('GET', `/api/fighters/${aId}`)).json as Fighter;
  const before = recordOf(api.db, aId);
  const tonight = fieldsOnFound({ ...announced, won: '22', kos: '15' }, false, usyk);
  deepStrictEqual(tonight.typedRecord, { won: 22, lost: 1, draws: 0, nc: 0, kos: 15 });
  const kept = patchForFound(usyk, tonight.fields, false);
  ok('patch' in kept);
  const after = (await api.call('PATCH', `/api/fighters/${aId}`, kept.patch)).json as Fighter;
  assertEquals(after.colors, 'Gold and white');
  assertEquals(after.weight, 174.5);
  deepStrictEqual(recordOf(api.db, aId), before);
  const used = patchForFound(after, { ...tonight.fields, won: '22' }, false);
  ok('patch' in used);
  deepStrictEqual(used.patch, { won: 22 });
  await api.call('PATCH', `/api/fighters/${aId}`, used.patch);
  deepStrictEqual(recordOf(api.db, aId), { ...before, won: 22 });
});

Deno.test("a found or edited fighter keeps a shared name; only a change into someone else's is refused (D44)", () => {
  const smiths = [fighter(2, 'Joe', 'Smith'), fighter(3, 'Joe', 'Smith'), schmoe];
  const one = smiths[0];
  // Picked from the list and saved as is: theirs, whoever else is a Joe Smith.
  assertEquals(renameProblem(smiths, { first_name: 'Joe', last_name: 'Smith' }, one, null), null);
  // Renamed into a free name: fine. Into Schmoe's: refused, with merge as the way.
  assertEquals(renameProblem(smiths, { first_name: 'Joe', last_name: 'Smyth' }, one, null), null);
  assertEquals(
    renameProblem(smiths, { first_name: 'Joe', last_name: 'Schmoe' }, one, null),
    'Joe Schmoe is already in your list; merge them on the fighters page instead',
  );
});

Deno.test('a name typed in full is the top match, so Enter and Save take the same fighter', () => {
  const all = [fighter(1, 'Joe', 'Leeds'), fighter(2, 'Joe', 'Lee', 'Bomber')];
  deepStrictEqual(findFighters(all, 'joe lee').map((f) => f.id), [2, 1]);
});

Deno.test('what a typed name comes to on Save is judged against every fighter (D38)', () => {
  const many = Array.from({ length: 12 }, (_, i) => fighter(100 + i, 'Joe', `Smith${i}`));
  const smith = fighter(9, 'Joe', 'Smith', 'The Very Long Nickname Indeed');
  const all = [
    ...many,
    smith,
    fighter(3, 'Tyson', 'Fury'),
    fighter(5, 'Mike', 'Tyson'),
    fighter(6, 'Mike', 'Tyson'),
  ];
  const pick = (typed: string, otherId: number | null = null) => resolveTyped(all, typed, otherId);

  // Found though twelve shorter names would fill the list first.
  deepStrictEqual(pick('Joe Smith'), { fighter: smith });
  // Already chosen on the other side: said so, never "not in the list".
  deepStrictEqual(pick('Tyson Fury', 3), {
    error: '"Tyson Fury" is already the other fighter',
    absent: false,
  });
  // A shared name stays the user's choice, whichever side is chosen.
  deepStrictEqual(pick('Mike Tyson', 5), {
    error: '2 fighters are called "Mike Tyson"; pick one from the list',
    absent: false,
  });
  deepStrictEqual(pick('Fury'), {
    error: 'pick "Fury" from the list (click, or Enter)',
    absent: false,
  });
  deepStrictEqual(pick('Joe Nobody'), {
    error: '"Joe Nobody" is not in the list; add them with + New fighter',
    absent: true,
  });
  deepStrictEqual(pick('  '), { error: 'type a name and pick from the list', absent: false });
});

Deno.test("a chosen fighter's name can be typed over: the box searches again, and never guesses", () => {
  const fury = fighter(3, 'Tyson', 'Fury', 'The Gypsy King');
  // The box holds the chosen name as the list shows it, or the search text.
  assertEquals(sideText(fury, ''), 'Tyson "The Gypsy King" Fury');
  assertEquals(sideText(null, 'tys'), 'tys');
  // Nothing typed over it: still chosen, with no search text left behind.
  deepStrictEqual(sideTyped(fury, 'Tyson "The Gypsy King" Fury'), { chosen: fury, query: '' });
  // The whole name replaced by one key, a letter rubbed out, or the box
  // emptied: a search for what the box holds now, and nobody chosen.
  deepStrictEqual(sideTyped(fury, 'u'), { chosen: null, query: 'u' });
  deepStrictEqual(sideTyped(fury, 'Tyson "The Gypsy King" Fur'), {
    chosen: null,
    query: 'Tyson "The Gypsy King" Fur',
  });
  deepStrictEqual(sideTyped(fury, ''), { chosen: null, query: '' });
  // With nobody chosen, typing is the search it always was.
  deepStrictEqual(sideTyped(null, 'usyk'), { chosen: null, query: 'usyk' });
  // What is left after an edit still finds them, and the name typed back in
  // full is theirs again on Save (D38).
  const all = [fury, fighter(4, 'Oleksandr', 'Usyk')];
  deepStrictEqual(findFighters(all, 'Tyson "The Gypsy King" Fur').map((f) => f.id), [3]);
  deepStrictEqual(resolveTyped(all, 'Tyson "The Gypsy King" Fury', null), { fighter: fury });
});

Deno.test("a side's matches show only while its list is open, nobody is chosen and something is typed", () => {
  const fury = fighter(3, 'Tyson', 'Fury');
  assertEquals(listShown(true, null, 'jes'), true);
  // Closed with Escape or by leaving the box: the text stays, the list goes.
  assertEquals(listShown(false, null, 'jes'), false);
  // Nothing typed, or spaces: nothing to list.
  assertEquals(listShown(true, null, ''), false);
  assertEquals(listShown(true, null, '  '), false);
  // A chosen fighter has no list under their name.
  assertEquals(listShown(true, fury, ''), false);
});

Deno.test('the click that brings the focus to a chosen name keeps it selected; a later click places the caret', () => {
  // Into a box that did not have the focus.
  assertEquals(pressEnters(false, null), true);
  // In a box that has it, from an earlier click or from Tab: an ordinary click.
  assertEquals(pressEnters(true, null), false);
  // Back from another window by clicking on the name: the box was focused
  // all along, and the press comes with the return ("jajoe", Erez 2026-11-26).
  assertEquals(pressEnters(true, 0), true);
  assertEquals(pressEnters(true, 40), true);
  // Back by the keyboard, and a click some time after: an ordinary click.
  assertEquals(pressEnters(true, 250), false);
  assertEquals(pressEnters(true, 5000), false);
});

Deno.test('the winner buttons name each answer a decision allows (§5)', () => {
  const names = { A: 'Tyson Fury', B: 'Oleksandr Usyk' };
  const sides = [{ value: 'A', label: 'Tyson Fury' }, { value: 'B', label: 'Oleksandr Usyk' }];
  deepStrictEqual(winnerChoices('UD', names), sides);
  deepStrictEqual(winnerChoices('TKO', names), sides);
  // One answer, said in words rather than left out.
  deepStrictEqual(winnerChoices('D', names), [{ value: 'draw', label: 'Draw' }]);
  deepStrictEqual(winnerChoices('MT', names), [{ value: 'draw', label: 'Draw' }]);
  deepStrictEqual(winnerChoices('NC', names), [{ value: 'none', label: 'No winner' }]);
});

Deno.test('the decision dialog offers the winners and asks for the round each code allows (§5)', () => {
  deepStrictEqual(winnersFor('UD'), ['A', 'B']);
  deepStrictEqual(winnersFor('KO'), ['A', 'B']);
  deepStrictEqual(winnersFor('MT'), ['draw']);
  deepStrictEqual(winnersFor('NC'), ['none']);
  assertEquals(roundAsked('KO'), 'needed');
  assertEquals(roundAsked('TD'), 'needed');
  assertEquals(roundAsked('UD'), 'last');
  assertEquals(roundAsked('NC'), 'optional');
  // A winner the new code still allows stays chosen; one it does not, goes.
  assertEquals(winnerAfter('TKO', 'A'), 'A');
  assertEquals(winnerAfter('UD', 'B'), 'B');
  assertEquals(winnerAfter('D', 'A'), 'draw');
  assertEquals(winnerAfter('UD', 'draw'), null);
  assertEquals(winnerAfter('KO', null), null);
  assertEquals(readJudge(''), null);
  assertEquals(readJudge('115'), 115);
  assertEquals(readJudge('11.5'), undefined);
});

const e = (a: number | null, b: number | null): Entry => ({ a, b });
const get = async (api: Api, id: number) =>
  (await api.call('GET', `/api/bouts/${id}`)).json as BoutView;
const noJudges = [{ a: null, b: null }, { a: null, b: null }, { a: null, b: null }] as BoutView[
  'card'
]['judges'];

Deno.test('End bout on a KO: the rules shape the card, the API takes it, and the records move once', async () => {
  const api = testApi();
  const { boutId, aId, bId } = await usykFury(api);
  const bout = await get(api, boutId);
  const entries = entriesOf(bout);
  entries[0] = e(10, 9);
  entries[1] = e(10, 9);
  entries[2] = e(10, null); // round 3 half typed when the stoppage came
  const knockdown = { round_no: 3, side: 'B' as const, points: 1, reason: 'knockdown' as const };
  assertEquals(lastTyped(entries), 3);

  const ko = { decision_type: 'KO' as const, winner: 'A' as const, round: 3, time: '2:01' };
  const { body, problems } = finalCard(bout, entries, [knockdown], ko, noJudges);
  deepStrictEqual(problems, []);
  deepStrictEqual(body?.rounds, [
    { round_no: 1, a: 10, b: 9 },
    { round_no: 2, a: 10, b: 9 },
    { round_no: 3, a: 0, b: 0 },
  ]);
  const res = await api.call('PUT', `/api/bouts/${boutId}/card`, body);
  assertEquals(res.status, 200);
  assertEquals(res.json.card.totals.b, 17); // 9 + 9 + (0 − 1)
  deepStrictEqual(recordOf(api.db, aId), { won: 22, lost: 0, draws: 0, nc: 0, kos: 15 });
  deepStrictEqual(recordOf(api.db, bId), { won: 34, lost: 1, draws: 1, nc: 0, kos: 24 });
});

Deno.test('End bout on a retirement, a TKO at 3:00: its round must be scored, is kept as typed, and counts as a KO (D55)', async () => {
  const api = testApi();
  const { boutId, aId, bId } = await usykFury(api);
  const bout = await get(api, boutId);
  const entries = entriesOf(bout);
  entries[0] = e(10, 9);
  entries[1] = e(9, 10);
  entries[2] = e(10, null); // round 3 half typed when the corner pulled him
  const rtd = { decision_type: 'TKO' as const, winner: 'A' as const, round: 3, time: '3:00' };

  const half = finalCard(bout, entries, [], rtd, noJudges);
  assertEquals(half.body, null);
  ok(half.problems.join(' ').includes('round 3 has one side empty'), half.problems.join(' '));

  entries[2] = e(10, 9);
  const { body, problems } = finalCard(bout, entries, [], rtd, noJudges);
  deepStrictEqual(problems, []);
  deepStrictEqual(body?.rounds, [
    { round_no: 1, a: 10, b: 9 },
    { round_no: 2, a: 9, b: 10 },
    { round_no: 3, a: 10, b: 9 },
  ]);
  const res = await api.call('PUT', `/api/bouts/${boutId}/card`, body);
  assertEquals(res.status, 200);
  deepStrictEqual(recordOf(api.db, aId), { won: 22, lost: 0, draws: 0, nc: 0, kos: 15 });
  deepStrictEqual(recordOf(api.db, bId), { won: 34, lost: 1, draws: 1, nc: 0, kos: 24 });
});

Deno.test('End bout says why it cannot finalise: a points decision on a half-scored card', async () => {
  const api = testApi();
  const { boutId } = await usykFury(api);
  const bout = await get(api, boutId);
  const entries = entriesOf(bout);
  entries[0] = e(10, 9);
  const ud = { decision_type: 'UD' as const, winner: 'A' as const, round: 12, time: null };
  const { body, problems } = finalCard(bout, entries, [], ud, noJudges);
  assertEquals(body, null);
  ok(problems.join(' ').includes('distance'), problems.join(' '));
});

Deno.test('a reopened bout keeps its card and result but not its count; End bout finalises it again (D32, D37)', async () => {
  const api = testApi();
  const { boutId, aId, bId } = await usykFury(api);
  const before = { a: recordOf(api.db, aId), b: recordOf(api.db, bId) };
  const ud = { decision_type: 'UD' as const, winner: 'A' as const, round: 12, time: '3:00' };
  const all = entriesOf(await get(api, boutId)).map(() => e(10, 9));
  const first = finalCard(await get(api, boutId), all, [], ud, noJudges);
  await api.call('PUT', `/api/bouts/${boutId}/card`, first.body);
  assertEquals(recordOf(api.db, aId).won, before.a.won + 1);

  const reopened = await api.call(
    'PUT',
    `/api/bouts/${boutId}/card`,
    reopenBody((await get(api, boutId)).card),
  );
  assertEquals(reopened.status, 200);
  assertEquals(reopened.json.is_draft, 1);
  deepStrictEqual(reopened.json.card.result, ud); // the card's shape depends on it
  deepStrictEqual(recordOf(api.db, aId), before.a);
  deepStrictEqual(recordOf(api.db, bId), before.b);

  // A round corrected while reopened still saves as a draft, and End bout
  // finalises the corrected card.
  const fixed = entriesOf(reopened.json);
  fixed[4] = e(9, 10);
  const again = finalCard(reopened.json, fixed, [], ud, noJudges);
  await api.call('PUT', `/api/bouts/${boutId}/card`, again.body);
  assertEquals(recordOf(api.db, aId).won, before.a.won + 1);
});

Deno.test('End bout on a round-1 KO after a knockdown, with nothing typed, records round 1 at 0–0', async () => {
  const api = testApi();
  const { boutId } = await usykFury(api);
  const bout = await get(api, boutId);
  const kd = { round_no: 1, side: 'B' as const, points: 1, reason: 'knockdown' as const };
  assertEquals(lastTyped(entriesOf(bout), [kd]), 1); // the dialog offers round 1
  const ko = { decision_type: 'KO' as const, winner: 'A' as const, round: 1, time: '2:59' };
  const { body } = finalCard(bout, entriesOf(bout), [kd], ko, noJudges);
  deepStrictEqual(body?.rounds, [{ round_no: 1, a: 0, b: 0 }]);
  const res = await api.call('PUT', `/api/bouts/${boutId}/card`, body);
  assertEquals(res.status, 200);
  assertEquals(res.json.card.totals.b, -1);
  // Reopening a KO card keeps it valid: round 1 is 0–0 only because of the KO.
  const reopened = await api.call('PUT', `/api/bouts/${boutId}/card`, reopenBody(res.json.card));
  assertEquals(reopened.status, 200);
});

Deno.test('End bout never drops what was typed: it says what to clear or correct', async () => {
  const api = testApi();
  const { boutId } = await usykFury(api);
  const bout = await get(api, boutId);
  const ko3 = { decision_type: 'KO' as const, winner: 'A' as const, round: 3, time: null };
  const refused = (
    entries: Entry[],
    deductions: Parameters<typeof finalCard>[2],
    words: string,
  ) => {
    const { body, problems } = finalCard(bout, entries, deductions, ko3, noJudges);
    assertEquals(body, null, words);
    ok(problems.join(' ').includes(words), `${words}: ${problems}`);
  };
  const typed = (rows: [number | null, number | null][]) => {
    const entries = entriesOf(bout);
    rows.forEach(([a, b], i) => (entries[i] = e(a, b)));
    return entries;
  };
  // One column typed and the other not: not an unscored card.
  refused(typed([[10, null], [10, null], [10, null]]), [], 'round 1 has one side empty');
  // Round 4 typed, but the KO was in 3 (the round the dialog offered was wrong).
  refused(typed([[10, 9], [10, 9], [10, 9], [10, 9]]), [], 'round 4 has points');
  // A knockdown in round 4 with the KO put in round 3.
  refused(typed([[10, 9], [10, 9], [10, 9]]), [{
    round_no: 4,
    side: 'B',
    points: 1,
    reason: 'knockdown',
  }], 'a deduction in round 4');
  // The stoppage round itself may be half typed: it becomes 0–0.
  const ok3 = finalCard(bout, typed([[10, 9], [10, 9], [10, null]]), [], ko3, noJudges);
  deepStrictEqual(ok3.body?.rounds.at(-1), { round_no: 3, a: 0, b: 0 });
});

Deno.test('End bout goes back to the card; Change decision on a finalised bout stays', () => {
  assertEquals(afterDecision(false, 7), '/events/7');
  assertEquals(afterDecision(true, 7), null);
});

Deno.test('saving the same finalised card again does not move the records twice (§6)', async () => {
  const api = testApi();
  const { boutId, aId } = await usykFury(api);
  const bout = await get(api, boutId);
  const entries = entriesOf(bout);
  entries[0] = e(10, 9);
  const ko = { decision_type: 'KO' as const, winner: 'A' as const, round: 2, time: '0:30' };
  const { body } = finalCard(bout, entries, [], ko, noJudges);
  await api.call('PUT', `/api/bouts/${boutId}/card`, body);
  const once = recordOf(api.db, aId);
  await api.call('PUT', `/api/bouts/${boutId}/card`, body);
  deepStrictEqual(recordOf(api.db, aId), once);
});

Deno.test('the bout form refuses a title of another class; the fighter form sends only what changed', () => {
  const title = (id: number, weight_class_id: number) =>
    ({ id, sanctioning_body: 'WBC', area: 'World', weight_class_id, interim: 0 }) as Title;
  const titles = [title(1, 18), title(2, 9)];
  deepStrictEqual(titlesOffClass([{ title_id: 1 }, { title_id: 2 }], titles, 18), [title(2, 9)]);
  deepStrictEqual(titlesOffClass([{ title_id: 1 }], titles, 18), []);
  // A contracted weight has no class: every belt is off it (D45).
  deepStrictEqual(titlesOffClass([{ title_id: 1 }], titles, null), [title(1, 18)]);

  const stored = { first_name: 'Tyson', weight: 281, weight_unit: 'st', won: 35, lost: 0 };
  // The form was opened on a list from before Fury's 35th win, and only the
  // weight was changed: the record is not sent back.
  deepStrictEqual(
    changedFields({ ...stored, won: 34 }, {
      first_name: 'Tyson',
      weight: 280,
      weight_unit: 'st',
      won: 34,
      lost: 0,
    }),
    { weight: 280 },
  );
  deepStrictEqual(changedFields(stored, { ...stored }), {});
});

Deno.test('the bout form sends the class chosen or the contracted weight typed, the other null (D26, D45)', () => {
  deepStrictEqual(readBoutWeight('class', 10, ''), {
    weight_class_id: 10,
    contracted_weight: null,
  });
  // What was typed in the box is ignored while a class is chosen.
  deepStrictEqual(readBoutWeight('class', 10, '150'), {
    weight_class_id: 10,
    contracted_weight: null,
  });
  deepStrictEqual(readBoutWeight('contracted', 10, ' 150.5 '), {
    weight_class_id: null,
    contracted_weight: 150.5,
  });
  // Pounds to the hundredth, as a fighter's weight is kept (D36).
  deepStrictEqual(readBoutWeight('contracted', 10, '147.255'), {
    weight_class_id: null,
    contracted_weight: 147.26,
  });
  for (const typed of ['', '  ', '0', '0.001', '-150', 'ten', '10st']) {
    ok('error' in readBoutWeight('contracted', 10, typed), JSON.stringify(typed));
  }
});

Deno.test('a choice of two or three is a row of buttons: the chosen one pressed, a press on another picks it, on the chosen one nothing', () => {
  const picked: string[] = [];
  const row = choiceRow(
    'Unit',
    [
      { value: 'lbs', label: 'lbs' },
      { value: 'kg', label: 'kg' },
      { value: 'st', label: 'st' },
    ],
    'lbs',
    (u) => picked.push(u),
  );
  // lit-html's TemplateResult: the row's values hold one template per
  // button, whose values are aria-pressed, the click handler, the swatch
  // and the label.
  const buttons = row.values.find(Array.isArray) as { values: unknown[] }[];
  deepStrictEqual(buttons.map((b) => b.values[0]), [true, false, false]);
  deepStrictEqual(buttons.map((b) => b.values[3]), ['lbs', 'kg', 'st']);
  for (const b of buttons) (b.values[1] as () => void)();
  deepStrictEqual(picked, ['kg', 'st']); // as a dropdown fires no change on its own option
});

Deno.test('End bout offers a stoppage the round after the last one scored, or the round already under way', () => {
  const blank = (n: number) => Array.from({ length: n }, () => e(null, null));
  const kd = (round_no: number) => ({
    round_no,
    side: 'B' as const,
    points: 1,
    reason: 'knockdown' as const,
  });

  // Round 1 scored, then stopped: round 2, not round 1 (Erez, 2026-11-20).
  const one = blank(8);
  one[0] = e(10, 9);
  assertEquals(stoppedRound(one, [], 8), 2);

  // Nothing typed: round 1; a knockdown logged in round 1 keeps it there.
  assertEquals(stoppedRound(blank(8), [], 8), 1);
  assertEquals(stoppedRound(blank(8), [kd(1)], 8), 1);

  // A knockdown logged in round 2 as it happened: still round 2.
  assertEquals(stoppedRound(one, [kd(2)], 8), 2);

  // A round half typed when the stoppage came is the round.
  const half = blank(8);
  half[0] = e(10, 9);
  half[1] = e(10, 9);
  half[2] = e(10, null);
  assertEquals(stoppedRound(half, [], 8), 3);

  // Every round scored: never past the scheduled rounds.
  const all = Array.from({ length: 4 }, () => e(10, 9));
  assertEquals(stoppedRound(all, [], 4), 4);
});

Deno.test('End bout offers each ending its round: a stoppage the round it was stopped in, a TD or T the last round on the card', () => {
  const blank = { a: null, b: null };
  // Rounds 1 and 2 scored on an eight-rounder: stopped in round 3, round 2 the last typed.
  const form = new DecisionForm(
    { A: 'Usyk', B: 'Fury' },
    8,
    { stopped: 3, typed: 2 },
    { result: null, judges: [blank, blank, blank] },
    false,
    () => Promise.reject(new Error('not saved in this test')),
  );
  for (const code of ['KO', 'TKO', 'DQ'] as const) {
    form.set({ code });
    assertEquals(form.roundShown(), '3', code);
  }
  for (const code of ['TD', 'T'] as const) {
    form.set({ code });
    assertEquals(form.roundShown(), '2', code); // its last round is scored (D22)
  }
  form.set({ code: 'UD' });
  assertEquals(form.roundShown(), '8');
  form.set({ code: 'NC' });
  assertEquals(form.roundShown(), '');
  form.set({ code: 'KO', round: '5' });
  assertEquals(form.roundShown(), '5'); // a typed round comes first
});

Deno.test('the arrow keys step a number box one up or down, within its limits, and leave what is not a whole number', () => {
  // A dialog's box: the deduction's points, 1 to 10.
  assertEquals(stepped('2', 1, { min: 1, max: 10 }), '3');
  assertEquals(stepped('2', -1, { min: 1, max: 10 }), '1');
  assertEquals(stepped('1', -1, { min: 1, max: 10 }), '1');
  assertEquals(stepped('10', 1, { min: 1, max: 10 }), '10');
  assertEquals(stepped('', 1, { min: 1, max: 10 }), '1'); // empty starts at the least
  assertEquals(stepped(' 4 ', 1, { min: 1 }), '5');

  // A score box: 9 or 10 only (§1), an empty one starting at 10.
  const points = { min: 9, max: 10, start: 10 };
  assertEquals(stepped('', 1, points), '10');
  assertEquals(stepped('', -1, points), '10');
  assertEquals(stepped('10', -1, points), '9');
  assertEquals(stepped('9', -1, points), '9');
  assertEquals(stepped('9', 1, points), '10');

  // A judge's total on twelve rounds: from 120 down.
  assertEquals(stepped('', -1, { min: 0, max: 120, start: 120 }), '120');
  assertEquals(stepped('116', -1, { min: 0, max: 120, start: 120 }), '115');

  // Not a whole number: left as typed.
  assertEquals(stepped('2:15', 1, { min: 0 }), null);
  assertEquals(stepped('10.5', 1, { min: 0 }), null);
});

Deno.test('a score box steps between 10 and 9, a lone 1 going up to 10, and only the bare arrows step', () => {
  assertEquals(steppedPoints('', 1), '10');
  assertEquals(steppedPoints('', -1), '10');
  assertEquals(steppedPoints('1', 1), '10'); // a 10 being typed (D35)
  assertEquals(steppedPoints('1', -1), '9');
  assertEquals(steppedPoints('10', -1), '9');
  assertEquals(steppedPoints('9', 1), '10');
  assertEquals(steppedPoints('10', 1), '10');
  assertEquals(steppedPoints('9', -1), '9');

  const key = (key: string, mods: Partial<KeyboardEvent> = {}) =>
    stepKey({
      key,
      shiftKey: false,
      altKey: false,
      metaKey: false,
      ctrlKey: false,
      isComposing: false,
      ...mods,
    } as KeyboardEvent);
  assertEquals(key('ArrowUp'), 1);
  assertEquals(key('ArrowDown'), -1);
  assertEquals(key('Enter'), 0);
  for (const mod of ['shiftKey', 'altKey', 'metaKey', 'ctrlKey', 'isComposing'] as const) {
    assertEquals(key('ArrowUp', { [mod]: true }), 0, mod); // the browser's own meaning
  }
});

Deno.test('the event form finds a venue by any part of it, in any order, accents and case ignored', () => {
  const venues = [
    { id: 1, name: 'T-Mobile Arena', city: 'Las Vegas', region: 'NV', country: 'USA' },
    { id: 2, name: 'O2 Arena', city: 'London', region: null, country: 'UK' },
    { id: 3, name: 'Wembley Stadium', city: 'London', region: null, country: 'UK' },
    { id: 4, name: 'Estadio Akron', city: 'Zapopan', region: 'Jalisco', country: 'México' },
  ];
  const ids = (query: string) => findVenues(venues, query).map((v) => v.id);
  deepStrictEqual(ids('vegas'), [1]);
  deepStrictEqual(ids('nv'), [1]);
  deepStrictEqual(ids('london'), [2, 3]); // by name within a city
  deepStrictEqual(ids('uk wembley'), [3]);
  deepStrictEqual(ids('mexico'), [4]);
  deepStrictEqual(ids('arena'), [2, 1]); // by country: UK before USA
  deepStrictEqual(ids('o2 arena'), [2]);
  deepStrictEqual(ids(''), []);
  deepStrictEqual(ids('tokyo'), []);
});

Deno.test('who brought a title in is a dropdown of four, and each choice is the holder it names (D127)', () => {
  const choices = holderChoices('Usyk', 'Fury');
  deepStrictEqual(choices.map((c) => c.label), ['Usyk', 'Fury', 'Vacant', 'Not recorded']);
  deepStrictEqual(choices.map((c) => holderOf(c.value)), ['A', 'B', 'vacant', null]);
});
