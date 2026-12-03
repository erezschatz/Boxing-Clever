# A champion's four figures on one row

## Context

Erez, 2026-12-03, with a screenshot of the scorecard for Oleksandr Usyk v
Ricardo Verhoeven: Usyk, the champion, has four figures (record, TBRB,
weight, colours), which wrapped, putting Colours on a second row. Verhoeven's
three sat level with that second row (D150, task
[marquee-stats-level](marquee-stats-level.md): the last rows are level),
leaving a gap under his nickname. Asked whether to fix the wrapping: "Yes,
fix it".

**Promise.** Each side's record, rank, weight and colours read on one row,
level with the other side's, at the width I score at.

**Acceptance.**
- [x] `.bp-stats`'s gap between figures is `clamp(1rem, 2.67vw, 2rem)` and the figures' size `clamp(1.15rem, 2vw, 1.5rem)`: the design's 2rem and 1.5rem from a 1,200 px wide window up, smaller below it; wrapping stays for windows narrower still; the test holds both rules
- [x] Nothing else in the marquee changes: the figures stay at the foot, the labels' size, the names, VS and the corner line are as before (diff)
- [x] `deno task test` and `deno task check` run green by Claude
- [ ] Erez: on Usyk v Verhoeven, at the window width of the screenshot, Usyk's four figures are on one row, level with Verhoeven's three, with no gap under "Rico"

## Decisions

### 2026-12-03 · The marquee's figures and the gap between them shrink with the window

**Decision** — The gap between a marquee's figures is `clamp(1rem, 2.67vw, 2rem)` and the figures' size `clamp(1.15rem, 2vw, 1.5rem)`, both the design's values from a 1,200 px window up. The figures still wrap when even that does not fit.
**Rejected** — Never wrapping (`nowrap`), which would push a long record or colours past the marquee's half on a narrow window. Shortening the labels or dropping a figure, which changes what the design shows. Levelling the first rows instead of the last, which would leave the same gap under the other side's figures, just lower down.
**Why** — The four figures overran their half by a little at a laptop's width (Colours went to a second row). Losing some space between them and a little type size keeps one row, as the design has it, without changing what is shown.

## Review · 2026-12-03

Read cold by an Explore subagent against the staged diff and this file
(`docs/reviewer.md`).

- **The gap reached 2rem only from 1,600 px.** The first draft's
  `clamp(1rem, 2vw, 2rem)` contradicted "from 1,200 px up". Answered before
  the commit: the gap is `clamp(1rem, 2.67vw, 2rem)`, 2rem from about
  1,200 px, 1rem at 600 px; the figures' `clamp(1.15rem, 2vw, 1.5rem)` is
  1.5rem from 1,200 px and 1.15rem at 920 px. The stylesheet, the test,
  this file and D197 give the same values.
- **The test holds the rules' text, not the layout.** As the record says;
  whether four figures fit at Erez's width is his open box.

It found nothing else changed (no media query or other rule overrides
`.bp-stats` or its `dd`), and the record true to the diff otherwise.

## What was done

2026-12-03. A side's figures shrink a little before they wrap.

- **Styles** (`front/style.css`): `.bp-stats` has a column gap of
  `clamp(1rem, 2.67vw, 2rem)` (was 2rem), and `.bp-stats dd` a size of
  `clamp(1.15rem, 2vw, 1.5rem)` (was 1.5rem), with the reason in the comment
  above `.bp-stats`. Wrapping, the foot alignment (D150) and every other rule
  are unchanged. No markup changed.
- **Docs**: SPEC's scorecard line says a side's four figures are on one row
  at a laptop's width. `deno task record` compiled the decision and added
  the task to `docs/PLAN.md`.

Tests: `tests/front/shell.test.ts`'s test of the figures' alignment also
holds the two new rules, as it holds the others (the rules' text, not the
layout). `deno task test` (394 passed) and `deno task check` green, run by
Claude 2026-12-03. Not seen in a browser by Claude: the last box is Erez's.

Reviewed by: Explore subagent (cold read, docs/reviewer.md), 2026-12-03
