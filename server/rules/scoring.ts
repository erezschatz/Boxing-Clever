// The scorecard's arithmetic and the shape a card must have (SPEC Scoring
// §1–4). The server validates every saved card with validateCard; the browser
// computes its running totals with roundTotal and boutTotal, so both agree.
//
// The scorecard is bookkeeping: the result is carried by the decision, not by
// the totals, so nothing here checks that the winner out-scored the loser.
//
// Pure: imports nothing outside server/rules/.
import {
  decisionShown,
  type DecisionType,
  ending,
  isDecisionType,
  type Side,
  type Winner,
  winnerFits,
} from './decisions.ts';

export type DeductionReason = 'knockdown' | 'low blow' | 'holding' | 'headbutt' | 'other';
export const DEDUCTION_REASONS: DeductionReason[] = [
  'knockdown',
  'low blow',
  'holding',
  'headbutt',
  'other',
];

export type CardRound = { round_no: number; a: number; b: number };
export type CardDeduction = {
  round_no: number;
  side: Side;
  points: number;
  reason: DeductionReason;
  note?: string | null;
};
export type Result = {
  decision_type: DecisionType;
  winner: Winner;
  round: number | null;
  time: string | null; // m:ss into the round
};
export type Card = {
  scheduled_rounds: number;
  rounds: CardRound[];
  deductions: CardDeduction[];
  result: Result | null;
  is_draft: boolean;
};

export type CardProblem = { rule: string; message: string };

// The longest scheduled distance the app accepts, matching the schema check.
export const MAX_ROUNDS = 15;
const ROUND_SECONDS = 180;

// §2: a round total is the points less that side's deductions in that round.
export function roundTotal(card: Card, roundNo: number, side: Side): number {
  const round = card.rounds.find((r) => r.round_no === roundNo);
  if (!round) return 0;
  const points = side === 'A' ? round.a : round.b;
  const deducted = card.deductions
    .filter((d) => d.round_no === roundNo && d.side === side)
    .reduce((sum, d) => sum + d.points, 0);
  return points - deducted;
}

// §3: a bout total is the sum of round totals over the recorded rounds.
export function boutTotal(card: Card, side: Side): number {
  return card.rounds.reduce((sum, r) => sum + roundTotal(card, r.round_no, side), 0);
}

// Every way the card breaks §1–5; an empty list means it may be saved.
export function validateCard(card: Card): CardProblem[] {
  const problems: CardProblem[] = [];
  const problem = (rule: string, message: string) => problems.push({ rule, message });

  if (!isWholeIn(card.scheduled_rounds, 1, MAX_ROUNDS)) {
    problem('scheduled-rounds', `scheduled rounds must be 1–${MAX_ROUNDS}`);
    return problems;
  }

  // §4: no gaps. The rows, in any order, are rounds 1, 2, … n, each once,
  // none beyond the schedule.
  const numbers = card.rounds.map((r) => r.round_no).sort((x, y) => x - y);
  if (!numbers.every((n, i) => n === i + 1)) {
    problem('no-gaps', 'rounds must be 1, 2, 3… with none missing or repeated');
  }
  if (numbers.length > card.scheduled_rounds) {
    problem('no-gaps', `${numbers.length} rounds recorded, ${card.scheduled_rounds} scheduled`);
  }
  const last = numbers.at(-1) ?? 0; // the highest round recorded
  const scored = numbers.length > 0; // an unscored card is valid with any result (D20)

  const result = card.result;
  if (result) checkResult(card, result, problem);
  if (!result && !card.is_draft) problem('finalise', 'a finalised bout needs a result');
  const code = result && isDecisionType(result.decision_type) ? result.decision_type : null;

  // §4: the card ends in the result round when the bout was stopped. After a
  // stoppage that round is 0–0; after a technical decision or draw it went to
  // the cards, and after a retirement (a TKO at 3:00) it was fought in full,
  // so either way it is scored like the others (D22, D55). Every other round
  // is scored.
  const end = result && code ? cardEnd(card, result) : null;
  for (const round of card.rounds) {
    if (end?.zero && round.round_no === end.round) {
      if (round.a !== 0 || round.b !== 0) {
        problem('stoppage-round', `round ${round.round_no} is the stoppage round and must be 0–0`);
      }
    } else if (!isScoredRound(round) && !isUnderWay(card, round, last)) {
      problem('points', `round ${round.round_no} must be 10–9, 9–10 or 10–10`);
    }
  }
  if (end && last > end.round) {
    problem('after-stoppage', `stopped in round ${end.round}, but ${last} rounds are recorded`);
  }
  if (end && scored && last < end.round) {
    problem(
      'no-gaps',
      `stopped in round ${end.round}: rounds ${last + 1}–${end.round} are missing`,
    );
  }

  // A points decision, or a no-contest that was not stopped, goes the distance.
  const kind = code && ending(code);
  if (!end && (kind === 'distance' || kind === 'either') && scored) {
    if (last !== card.scheduled_rounds) {
      problem(
        'distance',
        `a ${decisionShown(code!)} goes the distance: score all ${card.scheduled_rounds} rounds`,
      );
    }
  }

  // §1, §4: deductions are whole points, belong to a recorded round, and
  // carry one of the known reasons.
  for (const d of card.deductions) {
    if (!isWholeIn(d.round_no, 1, last)) {
      problem('deduction', `deduction in round ${d.round_no}, which is not recorded`);
    }
    if (d.side !== 'A' && d.side !== 'B') problem('deduction', `deduction side ${d.side}`);
    if (!isWholeIn(d.points, 1, 10)) problem('deduction', `deduction of ${d.points} points`);
    if (!DEDUCTION_REASONS.includes(d.reason)) {
      problem('deduction', `unknown deduction reason "${d.reason}"`);
    }
  }

  return problems;
}

// A draft with no result may end in a round under way: 0–0, holding at least
// one of the deductions logged as they happened (a knockdown before the round is
// scored), so a save or a reload keeps them (task kd-in-round-under-way).
// Scoring that round replaces it; ending the bout in it makes it the §4
// stoppage round, which is 0–0 already.
export function isUnderWay(card: Card, { round_no, a, b }: CardRound, last: number): boolean {
  return card.is_draft && card.result === null && round_no === last && a === 0 && b === 0 &&
    card.deductions.some((d) => d.round_no === round_no);
}

// §1: 10 to the winner of the round, 9 to the loser, or 10–10. A 10–8 is a
// 10–9 with a deduction, never points of 8.
function isScoredRound({ a, b }: CardRound): boolean {
  return (a === 10 && b === 9) || (a === 9 && b === 10) || (a === 10 && b === 10);
}

// The round the card ends in, and whether it is a 0–0 stoppage round; null
// when the result went the distance. A no-contest is a stoppage when it ended
// before the last scheduled round, or in it with that round's row at 0–0;
// otherwise it went the distance (D20).
function cardEnd(card: Card, result: Result): { round: number; zero: boolean } | null {
  if (!isDecisionType(result.decision_type) || result.round === null) return null;
  if (!isWholeIn(result.round, 1, card.scheduled_rounds)) return null; // reported by checkResult
  const round = result.round;
  switch (ending(result.decision_type)) {
    case 'stoppage':
      return { round, zero: !isRetirement(result) };
    case 'cards':
      return { round, zero: false };
    case 'either': {
      if (round < card.scheduled_rounds) return { round, zero: true };
      const row = card.rounds.find((r) => r.round_no === round);
      return row && row.a === 0 && row.b === 0 ? { round, zero: true } : null;
    }
    case 'distance':
      return null;
  }
}

// A corner retirement after round X is a TKO at 3:00 of round X (D55, §5).
// Round X was fought in full and judged, so it is scored like any other
// round, and the card ends there. Any other stoppage, a KO at the bell
// included, keeps its 0–0 round.
function isRetirement(result: Result): boolean {
  return result.decision_type === 'TKO' && result.time === RETIREMENT_TIME;
}
const RETIREMENT_TIME = '3:00';

function checkResult(
  card: Card,
  result: Result,
  problem: (rule: string, message: string) => void,
) {
  if (!isDecisionType(result.decision_type)) {
    problem('decision', `unknown decision type "${result.decision_type}"`);
    return;
  }
  const code = result.decision_type;
  if (!winnerFits(code, result.winner)) {
    problem('winner', `a ${decisionShown(code)} cannot have winner "${result.winner}"`);
  }
  const kind = ending(code);
  if (result.round === null) {
    // On an unscored card there is no stoppage round to place (D20).
    if ((kind === 'stoppage' || kind === 'cards') && card.rounds.length > 0) {
      problem('result-round', `a ${code} needs the round it ended in`);
    }
  } else if (!isWholeIn(result.round, 1, card.scheduled_rounds)) {
    problem(
      'result-round',
      `round ${result.round} is outside the ${card.scheduled_rounds} scheduled`,
    );
  } else if (kind === 'distance' && result.round !== card.scheduled_rounds) {
    problem('result-round', `a ${code} ends in the last scheduled round`);
  }
  if (result.time !== null && !isRoundTime(result.time)) {
    problem('result-time', `time "${result.time}" is not m:ss within a round`);
  }
}

function isRoundTime(time: string): boolean {
  const match = /^(\d):([0-5]\d)$/.exec(time);
  return match !== null && Number(match[1]) * 60 + Number(match[2]) <= ROUND_SECONDS;
}

function isWholeIn(n: number, min: number, max: number): boolean {
  return Number.isInteger(n) && n >= min && n <= max;
}

// §4, as the decision makes it: the card a result implies, from the rounds
// as scored. A bout stopped in round n keeps rounds 1 to n−1 as scored and
// has round n at 0–0 with only its own deductions; one sent to the cards in
// round n keeps rounds 1 to n as scored. Either way nothing after round n
// is recorded, its deductions included. A bout that went the distance, or
// a card with nothing on it at all, no round and no deduction (watched,
// not scored: D20), is left as it is. A knockdown and a stop in round 1 is
// scored: round 1 at 0–0 with the knockdown. Whether the result
// fits the card is still validateCard's to say: a missing round stays
// missing, so the user is told.
export function shapeForResult(card: Card): Pick<Card, 'rounds' | 'deductions'> {
  const { rounds, deductions, result } = card;
  const scored = rounds.length > 0 || deductions.length > 0;
  const end = result && scored ? cardEnd(card, result) : null;
  if (!end) return { rounds, deductions };
  const kept = rounds.filter((r) => r.round_no < end.round);
  const last = rounds.find((r) => r.round_no === end.round);
  if (end.zero) kept.push({ round_no: end.round, a: 0, b: 0 });
  else if (last) kept.push(last);
  return {
    rounds: kept.sort((x, y) => x.round_no - y.round_no),
    deductions: deductions.filter((d) => d.round_no <= end.round),
  };
}

// Where a result says the card ends, for a card with something on it: the
// round and whether it is a 0–0 stoppage round (§4, D20, D22); null when it
// went the distance. The decision dialog's card is built against it.
export function resultEnd(card: Card): { round: number; zero: boolean } | null {
  return card.result ? cardEnd(card, card.result) : null;
}
