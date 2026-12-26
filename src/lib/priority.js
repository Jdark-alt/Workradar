// The ranking rules. AI is never involved here: the same item always gets the same score.
import { NOW, ME } from '../data/seed.js';

const IMPACT = {
  outage: [25, 'A customer cannot use it'],
  some: [15, 'Some customers are affected'],
  indirect: [10, 'Affects customers indirectly'],
  none: [0, 'No customer impact'],
};
const DAY = 1440;

export function deadline(item, now = NOW) {
  if (item.due < now) return [30, 'Overdue'];
  const days = Math.floor(item.due / DAY) - Math.floor(now / DAY);
  if (days === 0) return [25, 'Due today'];
  if (days === 1) return [12, 'Due tomorrow'];
  if (days <= 6) return [5, 'Due this week'];
  return [0, 'No deadline this week'];
}

export function score(item, now = NOW) {
  const [due, dueText] = deadline(item, now);
  const [impact, impactText] = IMPACT[item.impact];
  const n = item.blocks.length;
  const mine = item.waitingOn === ME;
  const old = n > 0 && item.blockedSince !== null && now - item.blockedSince > DAY;
  const factors = [
    { label: 'Deadline', points: due, max: 30, text: dueText },
    { label: 'Customer impact', points: impact, max: 25, text: impactText },
    { label: 'People blocked', points: Math.min(n * 12, 24), max: 24, text: n === 0 ? 'Nobody is blocked' : n === 1 ? '1 person is blocked' : `${n} people are blocked` },
    { label: 'Waiting on you', points: mine ? 15 : 0, max: 15, text: mine ? 'Needs your decision' : 'Not waiting on you' },
    { label: 'Blocked over a day', points: old ? 6 : 0, max: 6, text: old ? 'Stuck for more than 24 hours' : 'No long wait' },
  ];
  return { total: factors.reduce((s, f) => s + f.points, 0), factors };
}

export const band = (total) => (total >= 60 ? 'now' : total >= 35 ? 'today' : 'later');
export const BANDS = { now: 'Act now', today: 'Today', later: 'Can wait' };

export function rank(items, now = NOW) {
  return items
    .map((i) => { const s = score(i, now); return { ...i, score: s.total, factors: s.factors, band: band(s.total) }; })
    .sort((a, b) => b.score - a.score || a.due - b.due);
}

// The two strongest reasons, in plain words.
export const reasons = (item) =>
  [...item.factors].filter((f) => f.points > 0).sort((a, b) => b.points - a.points).slice(0, 3).map((f) => f.text);
