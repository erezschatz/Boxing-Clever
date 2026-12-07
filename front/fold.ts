// A section of a list filed under folding headings: the fighters page's
// letters (task fighters-folded) and the venues page's countries (task
// venues-page). The heading is a button with the key large, its count, and
// "fold" or "open" (shown, not read out: the button's aria-expanded says
// it). Folded, it is that row alone, as a folded year is on the events page.
import { html, type TemplateResult } from './component.ts';

// The set of open keys with `key` opened or folded.
export function toggled(open: Set<string>, key: string): Set<string> {
  const next = new Set(open);
  if (!next.delete(key)) next.add(key);
  return next;
}

export function foldingGroup(group: {
  key: string;
  keyClass?: string;
  count: string;
  isOpen: boolean;
  toggle: () => void;
  list: () => TemplateResult;
}): TemplateResult {
  return html`
    <section class="fl-letter">
      <h2>
        <button type="button" class="fl-lbtn" aria-expanded=${group.isOpen} @click=${group
          .toggle}>
          <span class="fl-big ${group.keyClass ?? ''}">${group.key}</span>
          <span class="fl-count">${group.count}<span aria-hidden="true">
              · ${group.isOpen ? 'fold' : 'open'}</span></span>
        </button>
      </h2>
      ${group.isOpen ? group.list() : ''}
    </section>
  `;
}
