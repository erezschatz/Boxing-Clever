// The fighters a TBRB name may be, offered on the linking page (D173). A
// suggestion is never a link: Erez clicks to link, and only then does the
// name become the fighter's alias (D14). So it may be generous with a
// spelling the board and Erez wrote differently ("Olexandr Usyk", "Alexander
// Usyk"), but not with a different man ("Jose Miranda", "Jason Mariner").
//
// Both names are compared without case, accents or punctuation, and with
// spellings of one sound made one ("ks" and "x", "y" and "i"). The board's
// last word must be the fighter's last name, or within one letter of it (two
// for a long name); its first word must be the fighter's first name within a
// letter (two from eight letters, three from twelve), or the one an initial
// of the other. A last name of several words is matched against as many of
// the board's.
// Words between them, a middle name on either side, are left out.
//
// Pure: no I/O.

export type Candidate = { id: number; first_name: string; last_name: string };
export type Suggestion = { fighter_id: number; exact: boolean };

export function suggestFighters(name: string, fighters: Candidate[]): Suggestion[] {
  const board = words(name);
  if (board.length < 2) return [];
  const scored: { fighter_id: number; exact: boolean; distance: number }[] = [];
  for (const f of fighters) {
    const exact = `${f.first_name} ${f.last_name}` === name;
    const first = words(f.first_name);
    const last = words(f.last_name);
    if (first.length === 0 || last.length === 0) continue;
    // A last name of several words ("De La Hoya") against as many of the
    // board's last words.
    if (board.length <= last.length) continue;
    const lastDistance = editDistance(board.slice(-last.length).join(''), last.join(''));
    const firstDistance = editDistance(board[0], first[0]);
    const lastClose = lastDistance <= (last.join('').length >= 8 ? 2 : 1);
    const firstClose =
      firstDistance <= Math.max(1, Math.floor(Math.max(board[0].length, first[0].length) / 4)) ||
      initialOf(board[0], first[0]);
    if (exact || (lastClose && firstClose)) {
      scored.push({ fighter_id: f.id, exact, distance: exact ? -1 : lastDistance + firstDistance });
    }
  }
  return scored
    .sort((a, b) => a.distance - b.distance || a.fighter_id - b.fighter_id)
    .map(({ fighter_id, exact }) => ({ fighter_id, exact }));
}

// A name as lowercase words of letters only: "O'Shaquie Foster" is
// ["oshaquie", "foster"], "José" is "jose", "Billam-Smith" one word.
function words(s: string): string[] {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 0)
    .map(fold);
}

// Spellings that are one sound written two ways, as names come through
// Cyrillic, Spanish or English: "Oleksandr" and "Alexander" differ in two
// letters once "ks" is "x". Double letters are one.
const FOLDS: [RegExp, string][] = [
  [/ks/g, 'x'],
  [/ck/g, 'k'],
  [/ph/g, 'f'],
  [/kh/g, 'h'],
  [/w/g, 'v'],
  [/y/g, 'i'],
  [/(.)\1/g, '$1'],
];
function fold(word: string): string {
  return FOLDS.reduce((w, [from, to]) => w.replace(from, to), word);
}

// "J" or "J." for "Jose": one of the two is a single letter that starts the other.
function initialOf(a: string, b: string): boolean {
  return (a.length === 1 && b.startsWith(a)) || (b.length === 1 && a.startsWith(b));
}

// Levenshtein distance: the fewest single-letter insertions, deletions or
// substitutions that turn one word into the other.
function editDistance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return prev[b.length];
}
