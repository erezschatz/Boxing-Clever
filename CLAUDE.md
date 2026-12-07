# CLAUDE.md — working in this repo

Boxing Clever is a boxing scorecard and a database of every fight its one user
has watched. This repo is the second version: an [Atrium](docs/SPEC.md#atrium)
chamber on Deno, Hono and lit-html, with one SQLite database. One developer,
one user, scoring on a laptop while watching. This file is how to work here;
what the app is lives in `docs/`.

## Read first, in this order

1. `docs/SPEC.md` — what the app is, scope, data model, API, stack. The contract.
2. `docs/DECISIONS.md` — why things are the way they are, and what was rejected.
   **Do not re-open a decision listed there without saying so explicitly**;
   propose a new entry, in a task file, that supersedes it instead of quietly
   doing it differently. Read it; never write it (it is compiled).
3. `docs/PLAN.md` — the ordered steps, milestones and what is not in scope,
   compiled from the task files with each step's derived status. Read it;
   never write it. Then the current step's file in `tasks/`, and
   `tasks/README.md` for the format.
4. `docs/BOXING-CLEVER-V1.md` when the question is "how did the old app do
   this?" — the predecessor lives in `~/dev/Boxing-Clever` and is still in use.
5. `docs/IMPORT.md` when touching the two data imports (v1 databases, the
   Numbers sheet). `docs/TBRB.md` when touching rankings.
6. `docs/SETUP.md` only for toolchain or deployment problems.

A new session with no memory of previous ones must be able to pick up from
these files alone. If something needed to continue the work is not in them, the
previous session failed the discipline below — fix the gap first.

## The Unities

The work, its record and its location are the same thing at the same time. Every commit
that changes source also carries its test, its doc line and a `## What was done` section
appended to the task file in `tasks/`, read cold against the diff by a reader that did not
write it: code, test, document, review are one unit. This is enforced, not requested:
`git commit` refuses an incomplete scene, and a Stop hook says what a half-recorded change
still lacks (`.claude/hooks/check-unit.mjs`). `CHANGELOG.md` is compiled from task records
at release (`deno task changelog -- <version>`) and is never edited by hand. A scene ends at
its commit, not at the end of a turn: if you are unsure, stop and ask, and leave the
change uncommitted until it is finished. If it is abandoned, revert it; do not leave it
for later.
Any choice with a rejected alternative gets a dated entry under `## Decisions` in the task
file of the work that made it; a listed decision is not reopened quietly but by a new
entry that supersedes it. `docs/DECISIONS.md` and `docs/PLAN.md` are read, never written:
they are compiled from the task files (`deno task record`), the commit carries the
compiler's output, and the gate refuses one where they are out of date. A review item
(`## Review` in the task file) is done when every *Done when* line holds for the running
program, not when its wording is satisfied; whatever a fix needs beyond its item is
recorded as a decision before it is built. Before committing, give the staged diff and
the task file to a reader that has not seen the work — a read-only subagent, never
yourself — to carry out `docs/reviewer.md`; write what it finds into the task file and
its name on the record's `Reviewed by:` line. Where the commit changes source, also give
the staged diff and the task's `## Context`, and nothing else of the task file, to a
design reader where your agent has one; each of its findings that is this change's is
answered before the commit: by the change, by a decision that says why it is left, or by
a decision the task file already holds. The agent does not claim a build is green or a
feature works where it runs; Erez does. A box you checked by
reading the code or by a command whose output you report, or a review box the reader
found to hold, you tick; do not ask anyone to tick it for you. A box that can only be
checked by running the program you leave open and hand to Erez, those boxes alone, each
with what to do and what should be seen. The developer's side of all this is
`docs/working-on-a-task.md`.

Status lives in exactly one place: a task file with no `## What was done`
section is open; with one and a box still open, recorded; with one and every box
ticked, done; listed in a compiled release, shipped.
The "done" marks in `PLAN.md` are compiled from that, never typed. The runbook that installed the
gates is `docs/UNITIES.md`; it is a migration, not a standing rule.

## Code rules

- TypeScript that a strong Node developer reads without pause. If a construct
  would be unreadable to such a developer in week one of Deno, write it the
  plain way. No decorators, no DI container, no class hierarchies for routing.
- Folder budget, and that is the budget: `server/` (`api/`, `db/`, `rules/`,
  `migrations/`, `tbrb/`, `import/`), `front/`, `tests/`, `scripts/`, `docs/`,
  `tasks/`. No `domain/`, `services/`, `utils/` grab-bags.
- One file per resource / page / rule set; split at ~400 lines.
- `server/rules/` is pure: no I/O, no Hono, no SQLite imports. The scoring
  rules are the subject matter of the app and must be testable with nothing
  running.
- SQL is written by hand in `server/db/`, one module per table, parameterised
  always. No query builder, no ORM (D3).
- Comments explain *why*. Every boxing rule encoded in code cites the spec
  section it implements.
- No new dependency without a row in the Stack table in `docs/SPEC.md` saying
  what it replaces and why it is rote. The chamber's dependencies also go in
  Atrium's import map at deploy time (D1), so every addition is paid twice.
- Tests state intended behaviour, never current behaviour. Test the
  boundaries (rules in, rules out; HTTP in, HTTP out; what a sequence of
  requests leaves in the database), never the parts. No test may import Hono
  internals or assert on SQL text.
- Never write to `~/dev/Boxing-Clever` (v1). It is read-only reference.

## Division of labour

The programmer holds the helm, the LLM has the oars. Claude implements the
current step, runs `deno test` and `deno check` in its own environment and
reports the result; those claims are only made when actually run. Erez runs the
chamber standalone on his machine, exercises it in the browser, mounts it in
Atrium, and says what happened. Claude does not claim the app works in the
browser or on the Atrium server; Erez does. Design passes (task 09) are run by
Erez in Claude Design and the result is handed back as reference material.
