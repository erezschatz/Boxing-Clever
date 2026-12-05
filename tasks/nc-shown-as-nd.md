# A no contest is shown as ND, No Decision

## Context

Erez, 2026-12-05, after the sheet's import: "the form, the records etc use
NC, it should be ND, No Decision".

The app's result with no winner has the code `NC`, labelled "No Contest";
records show "1 NC", the fighter card's squares and marks "NC", the record
boxes "NC". The sheet already reads its `ND` as this result (D199), and a
no contest no longer moves a record (D204).

**Promise.** Wherever the app names the result nobody won, it says ND, No
Decision.

**Acceptance.**
- [x] The decision list in the scorecard's decision dialog reads `ND · No Decision`; a result reads `ND 3`; a record reads `…, 1 ND`; the record boxes read Won, KOs, Lost, Drawn, ND; the fighter card's mark and its "As witnessed" summary say ND and no decision; a kept result's description ends `, ND` (tests)
- [x] The card's rules say "a ND goes the distance" and "a ND cannot have winner …" where they named NC
- [x] The wire and the database keep `NC`: a card saved with `NC` is accepted as before (the existing API and import tests, unchanged)
- [x] `deno task test` and `deno task check` run green by Claude
- [ ] Erez: run `deno task build`, open a fighter with a no decision and a bout's decision dialog → ND and No Decision where NC and No Contest were

## Decisions

### 2026-12-05 · NC is shown as ND, No Decision; the code stays NC

**Decision** — The result with no winner is shown as `ND`, "No Decision",
everywhere the pages, the forms and the card's messages name it: the
decision list, the result, the record's figure and boxes, the fighter
card's marks and summary, and a kept result's description. One function
(`decisionShown` in `server/rules/decisions.ts`) turns the code into what
is shown. The code stays `NC` on the wire, in the database and in the
imports; this does not reopen D199, which kept one code for the result
nobody won.
**Rejected** — Renaming the code to `ND`: a migration of the bouts' CHECK
and rows, the API's enum and both imports' tables, for what is a word on the
page. Keeping both NC and ND as results of their own: rejected by D199.
Changing kept results already stored ("…, NC"): their text was written when
the bout was deleted, and is left as it was.
**Why** — Erez: "it should be ND, No Decision". What the user sees is a
label; the code is the contract (SPEC Scoring §5: "the wire carries the
code, never a display label").

## What was done

2026-12-05. The result nobody won reads ND, No Decision.

- **Rules** (`server/rules/decisions.ts`): NC's label is "No Decision";
  `decisionShown` gives a code as shown, `ND` for `NC`. `server/rules/scoring.ts`
  names the code that way in "goes the distance" and "cannot have winner".
- **Front**: `front/format.ts` (the result, the record text, the fighter
  card's mark, now `ND`), `front/fighter-page.ts` (the record's figure, the
  "As witnessed" summary and squares), `front/entry.ts` and
  `front/fighter-form.ts` (the record box ND), `front/decision-form.ts`
  (the list shows `ND · No Decision`), `front/style.css` (the `.nc` square
  and mark classes are `.nd`, as the mark now gives).
- **API** (`server/api/bouts.ts`): a kept result's description ends with the
  code as shown.
- **Docs**: `docs/SPEC.md` Scoring §5 says the pages show NC as ND;
  `deno task record` compiled the decision and the plan line.

Tests: `tests/rules/decisions.test.ts` (label and `decisionShown`),
`tests/front/shell.test.ts` (result `ND 3`, record `1 ND`, mark `ND`),
`tests/front/forms.test.ts` (the ND box and its error),
`tests/api/delete.test.ts` (a kept ND's description). `deno task test` (397
passed) and `deno task check` green, run by Claude 2026-12-05.

Read cold against the staged diff (`docs/reviewer.md`): all three hold;
nothing in `front/` or `server/` still shows NC or No Contest to the user,
and `outcomeFor`'s one caller, its classes, aria-label and summary all moved
to ND.

Reviewed by: Explore subagent (cold read, docs/reviewer.md), 2026-12-05
