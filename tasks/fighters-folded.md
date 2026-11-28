# The fighters page starts folded

## Context

Erez, 2026-11-28, with 1,294 fighters in the database after both imports: "The fighters page is huge, fold all the letters like the event page".

**Promise.** The fighters page opens short: a row per letter, and I open the letter I want.

**Acceptance.**
- [x] Claude: `/fighters` starts with every letter folded; a click opens or folds one letter
- [x] Claude: a folded letter is its row alone (the letter, its count, "open"), as a folded year is on the events page
- [ ] Erez: the page seen in the browser, folded, with a letter opened and folded again

## Decisions

### 2026-11-28 · Every letter on the fighters page starts folded, and a folded letter is its row alone

**Decision** — `/fighters` opens with every letter folded. A folded letter shows the letter, its count and "open", and nothing under it; its last names are no longer listed. Opening and folding one letter is as before.
**Rejected** — Every letter open at first, as D95 had it; a folded letter listing its last names, as D94 had it, which with 1,294 fighters still fills the page; opening the first letter, as the events page opens the newest year, since no letter is the one most wanted.
**Why** — Erez, 2026-11-28: "The fighters page is huge, fold all the letters like the event page". A folded year on the events page is its row alone. This supersedes D95's "Every letter starts open" and D94's last sentence; the rest of both stands.
Supersedes: D94, D95

## What was done

2026-11-28. `front/fighters-page.ts` keeps the letters that are open (`open`, empty at first) instead of those that are folded, and a folded letter renders its row alone; the `.fl-preview` rule is gone from `front/style.css`. `docs/SPEC.md` says the page starts folded. `tests/front/fighters.test.ts` checks that a new page has every letter folded and that a letter opens and folds on its own. Verified by `deno task test`, `deno task check`, `deno fmt --check`, `deno lint` and `deno task build`. Not seen in the browser: that is Erez's box.

Reviewed by: read-only Explore subagent, a cold read per `docs/reviewer.md` of the staged diff, 2026-11-28: all three questions held, no findings
