// The 100-point ranking, for work read from the database. Used by the app and by the summary function.
const DAY = 86400000;
const IMPACT = {
  outage: [25, 'A customer cannot use it'], some: [15, 'Some customers are affected'],
  indirect: [10, 'Affects customers indirectly'], none: [0, 'No customer impact'],
};
const dayNumber = (t, timeZone) => {
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(t).split('-');
  return Date.UTC(+y, +m - 1, +d) / DAY;
};

// task: { due_at, impact, waiting_on, blocked_since, waiting: [person ids] }. viewer: the manager's id.
export function score(task, { now, viewer, timeZone = 'Asia/Kolkata' }) {
  const t = new Date(now).getTime(), due = new Date(task.due_at).getTime();
  const days = dayNumber(due, timeZone) - dayNumber(t, timeZone);
  const deadline = due < t ? [30, 'Overdue'] : days === 0 ? [25, 'Due today'] : days === 1 ? [12, 'Due tomorrow'] : days <= 6 ? [5, 'Due this week'] : [0, 'No deadline this week'];
  const [impact, impactText] = IMPACT[task.impact];
  const n = task.waiting?.length ?? 0;
  const mine = task.waiting_on === viewer;
  const old = n > 0 && !!task.blocked_since && t - new Date(task.blocked_since).getTime() > DAY;
  const factors = [
    { label: 'Deadline', points: deadline[0], max: 30, text: deadline[1] },
    { label: 'Customer impact', points: impact, max: 25, text: impactText },
    { label: 'People blocked', points: Math.min(n * 12, 24), max: 24, text: n === 0 ? 'Nobody is blocked' : n === 1 ? '1 person is blocked' : `${n} people are blocked` },
    { label: 'Waiting on you', points: mine ? 15 : 0, max: 15, text: mine ? 'Needs your decision' : 'Not waiting on you' },
    { label: 'Blocked over a day', points: old ? 6 : 0, max: 6, text: old ? 'Stuck for more than 24 hours' : 'No long wait' },
  ];
  return { total: factors.reduce((s, f) => s + f.points, 0), factors };
}
export const band = (total) => (total >= 60 ? 'now' : total >= 35 ? 'today' : 'later');
export const rank = (tasks, options) => tasks
  .map((t) => { const s = score(t, options); return { ...t, score: s.total, factors: s.factors, band: band(s.total) }; })
  .sort((a, b) => b.score - a.score || new Date(a.due_at) - new Date(b.due_at));
