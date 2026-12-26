// What the manager changed, kept apart from the source data so it can be undone and saved.
import { NOW, ME, people, seedItems, seedEvents } from '../data/seed.js';
import { rank } from './priority.js';
import { first } from './format.js';

export const empty = { changes: {}, log: [], past: [] };
const KEY = 'workradar-v1';
export const load = () => { try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return empty; } };
export const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage is off: the app still works for this visit */ } };

export function reducer(state, action) {
  if (action.type === 'reset') return empty;
  if (action.type === 'undo') {
    const [prev, ...rest] = state.past;
    return prev ? { ...prev, past: rest } : state;
  }
  const item = seedItems.find((i) => i.id === action.id);
  const now = { ...item, ...state.changes[action.id] };
  let change, text, kind = 'info';
  if (action.type === 'assign') {
    // If work was waiting on its old owner, it now waits on the new one.
    change = { owner: action.to, ...(now.waitingOn && now.waitingOn === now.owner && now.waitingOn !== ME ? { waitingOn: action.to } : {}) };
    text = `You assigned “${item.title}” to ${action.to === ME ? 'yourself' : first(people[action.to].name)}`;
  } else if (action.type === 'done') {
    change = { status: 'done', doneAt: NOW, snoozedUntil: null };
    text = `You marked “${item.title}” done`; kind = 'done';
  } else if (action.type === 'snooze') {
    change = { status: 'snoozed', snoozedUntil: action.until };
    text = `You snoozed “${item.title}” until ${action.until}`;
  } else if (action.type === 'reopen') {
    change = { status: 'open', snoozedUntil: null, doneAt: null };
    text = `You brought back “${item.title}”`;
  } else return state;
  return {
    changes: { ...state.changes, [action.id]: { ...state.changes[action.id], ...change } },
    log: [...state.log, { time: NOW, text, item: action.id, kind }],
    past: [{ changes: state.changes, log: state.log }, ...state.past.map(({ changes, log }) => ({ changes, log }))].slice(0, 20),
  };
}

export function view(state) {
  const all = rank(seedItems.map((i) => ({ ...i, ...state.changes[i.id] })));
  const open = all.filter((i) => i.status === 'open');
  return {
    all, open,
    snoozed: all.filter((i) => i.status === 'snoozed'),
    done: all.filter((i) => i.status === 'done'),
    // Snoozing hides work from the feed, but the people it blocks are still blocked.
    blocked: all.filter((i) => i.status !== 'done' && i.blocks.length).sort((a, b) => a.blockedSince - b.blockedSince),
    events: [...seedEvents, ...state.log],
    load: Object.fromEntries(Object.keys(people).map((p) => [p, open.filter((i) => i.owner === p).length])),
  };
}

export function search(items, query, source) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return items.flatMap((i) => {
    const signals = i.signals.filter((s) => !source || s.source === source);
    if (source && !signals.length) return [];
    const base = [i.id, i.title, i.summary, i.owner ? people[i.owner].name : 'no owner', ...i.blocks.map((b) => people[b].name)].join(' ').toLowerCase();
    const hay = (source ? '' : base) + ' ' + signals.map((s) => `${s.who} ${s.text}`).join(' ').toLowerCase();
    if (!terms.every((t) => hay.includes(t))) return [];
    return [{ item: i, signal: signals.find((s) => terms.some((t) => `${s.who} ${s.text}`.toLowerCase().includes(t))) ?? null }];
  });
}
