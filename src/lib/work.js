// The work in the database: load it, rank it, save changes and undo them.
import { useCallback, useEffect, useRef, useState } from 'react';
import { rank } from '../../supabase/functions/_shared/priority.js';
import { db } from './supabase.js';
import { first, makeClock } from './words.js';

export const BANDS = { now: 'Act now', today: 'Today', later: 'Can wait' };
// The strongest reasons for a score, in plain words.
export const reasons = (task) => task.factors.filter((f) => f.points > 0).sort((a, b) => b.points - a.points).slice(0, 3).map((f) => f.text);

// The access rules decide which rows come back, so there is nothing to filter here.
export async function load(client) {
  const read = async (q) => { const { data, error } = await q; if (error) throw new Error(error.message); return data; };
  const from = (table) => client.from(table).select('*');
  const [people, tasks, waiting, messages, events, settings] = await Promise.all([
    read(from('people')), read(from('tasks')), read(from('task_waiting')), read(from('messages')),
    read(from('events').order('happened_at', { ascending: false }).order('id', { ascending: false }).limit(200)), read(from('settings').single()),
  ]);
  return { people, tasks, waiting, messages, events, settings, now: settings.demo_now ?? new Date().toISOString() };
}

// Everything a screen needs, worked out from the rows.
export function view(raw, me) {
  const { now, settings: { timezone: timeZone } } = raw;
  const time = makeClock(now, timeZone);
  const manager = me.access === 'manager';
  const people = Object.fromEntries(raw.people.map((p) => [p.id, p]));
  const awake = (t) => t.status === 'snoozed' && t.snoozed_until && new Date(t.snoozed_until) <= new Date(now);
  const all = rank(raw.tasks.map((t) => ({
    ...t, status: awake(t) ? 'todo' : t.status,
    waiting: raw.waiting.filter((w) => w.task_id === t.id).map((w) => w.person_id),
    messages: raw.messages.filter((m) => m.task_id === t.id).sort((a, b) => new Date(a.sent_at) - new Date(b.sent_at)),
  })), { now, viewer: manager ? me.id : me.manager_id, timeZone });
  const open = all.filter(isOpen);
  const name = (id) => (id ? people[id]?.name ?? 'Someone outside the team' : 'No owner');
  const team = raw.people.filter((p) => p.id === me.id || p.manager_id === me.id);
  return {
    me, manager, time, timeZone, rows: raw, people: raw.people, team, all, open, name,
    call: (id) => (id === me.id ? 'You' : id ? first(name(id)) : 'No owner'),
    snoozed: all.filter((t) => t.status === 'snoozed'),
    done: all.filter((t) => t.status === 'done'),
    // Snoozing hides work from the feed, but the people it blocks are still blocked.
    blocked: all.filter((t) => t.status !== 'done' && t.waiting.length).sort((a, b) => new Date(a.blocked_since) - new Date(b.blocked_since)),
    events: raw.events.filter((e) => time.days(e.happened_at) === 0).sort((a, b) => new Date(a.happened_at) - new Date(b.happened_at) || a.id - b.id),
    load: Object.fromEntries(team.map((p) => [p.id, open.filter((t) => t.owner_id === p.id).length])),
  };
}
export const isOpen = (t) => t.status === 'todo' || t.status === 'in_progress';

// One person's work, in the order they need it. A manager and the person get the same answer.
export function personWork(data, id) {
  const today = data.time.date(0);
  const own = data.all.filter((t) => t.owner_id === id);
  const left = own.filter((t) => t.status !== 'done').sort((a, b) => (a.planned_for ?? '9').localeCompare(b.planned_for ?? '9') || new Date(a.due_at) - new Date(b.due_at));
  // Today is what was planned for today or before, and anything due by the end of today.
  const now = (t) => isOpen(t) && ((t.planned_for && t.planned_for <= today) || data.time.days(t.due_at) <= 0);
  return {
    waitingOn: data.blocked.filter((t) => t.waiting_on === id && t.waiting.some((p) => p !== id)),
    waitingFor: data.blocked.filter((t) => t.waiting.includes(id) && t.waiting_on !== id),
    today: left.filter(now), later: left.filter((t) => !now(t)),
    done: own.filter((t) => t.status === 'done' && data.time.days(t.done_at) === 0),
    hours: own.filter(isOpen).reduce((n, t) => n + Number(t.hours ?? 0), 0),
  };
}

// The manager's team, one entry for each person. Blocked people first, then by name: never by output.
export function crew(data) {
  const today = data.time.date(0);
  return data.team.filter((p) => p.id !== data.me.id).map((person) => {
    const { hours, waitingFor } = personWork(data, person.id);
    const open = data.open.filter((t) => t.owner_id === person.id).sort((a, b) => new Date(a.due_at) - new Date(b.due_at));
    const started = open.filter((t) => t.status === 'in_progress');
    return {
      person, hours, next: open[0],
      doing: started.find((t) => t.planned_for && t.planned_for <= today) ?? started[0] ?? open[0],
      stuck: [...waitingFor].sort((a, b) => b.score - a.score), // the most pressing one first
    };
  }).sort((a, b) => !!b.stuck.length - !!a.stuck.length || a.person.name.localeCompare(b.person.name));
}

// The planner: five days from today, work planned after that, and work with no day.
export const FULL_DAY = 8;
export function week(data, id) {
  const { date, dayName } = data.time;
  const own = data.open.filter((t) => t.owner_id === id).sort((a, b) => new Date(a.due_at) - new Date(b.due_at));
  const days = [0, 1, 2, 3, 4].map((n) => {
    // Work planned for a day that has passed is still to do, so it shows today.
    const tasks = own.filter((t) => t.planned_for && (n ? t.planned_for === date(n) : t.planned_for <= date(0)));
    return { n, date: date(n), name: dayName(n), tasks, hours: tasks.reduce((h, t) => h + Number(t.hours ?? 0), 0) };
  });
  return { days, later: own.filter((t) => t.planned_for > date(4)), unplanned: own.filter((t) => !t.planned_for) };
}

export function search(data, query, source) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return data.all.flatMap((task) => {
    const messages = task.messages.filter((m) => !source || m.source === source);
    if (source && !messages.length) return [];
    const base = source ? '' : [task.id, task.title, task.summary, data.name(task.owner_id), ...task.waiting.map(data.name)].join(' ');
    const text = [base, ...messages.map((m) => `${m.sender} ${m.body}`)].join(' ').toLowerCase();
    if (!terms.every((t) => text.includes(t))) return [];
    return [{ task, message: messages.find((m) => terms.some((t) => `${m.sender} ${m.body}`.toLowerCase().includes(t))) ?? null }];
  });
}

// What each action writes.
export const change = (action) => ({
  assign: { owner_id: action.to }, done: { status: 'done' }, reopen: { status: 'todo' },
  start: { status: 'in_progress' }, pause: { status: 'todo' },
  snooze: { status: 'snoozed', snoozed_until: action.until }, plan: { planned_for: action.date },
}[action.type]);

export async function save(client, id, values) {
  const { data, error } = await client.from('tasks').update(values).eq('id', id).select();
  if (error) throw new Error(error.message);
  if (!data.length) throw new Error('No task was changed'); // the access rules hid it
  return data[0];
}

// The database gives a new task its number and source.
export async function insert(client, values) {
  const { data, error } = await client.from('tasks').insert(values).select().single();
  if (error) throw new Error(error.message);
  return data;
}

const UNDO = ['owner_id', 'waiting_on', 'status', 'snoozed_until', 'done_at', 'planned_for'];
const pick = (task, keys) => Object.fromEntries(keys.map((k) => [k, task[k]]));
const same = (a, b) => a === b || (!!a && !!b && new Date(a).getTime() === new Date(b).getTime());

// Undo writes the old values back. The database moves a wait along with the owner, and stamps the finish
// time itself, so anything it changed on the way is put right with a second write.
export async function restore(client, old) {
  const row = await save(client, old.id, pick(old, UNDO));
  const off = UNDO.filter((k) => !same(row[k], old[k]));
  return off.length ? save(client, old.id, pick(old, off)) : row;
}

// Changes show at once and are saved in order. If a save fails, the task goes back to how it was.
export function useWork(me) {
  const [raw, setRaw] = useState(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef(null), turn = useRef(0), waiting = useRef(0), queue = useRef(Promise.resolve());
  const put = useCallback((next) => { latest.current = next; setRaw(next); }, []);
  const patch = useCallback((id, values) => put({ ...latest.current, tasks: latest.current.tasks.map((t) => (t.id === id ? { ...t, ...values } : t)) }), [put]);

  const reload = useCallback(async () => {
    const mine = ++turn.current;
    setFailed(false);
    try {
      const next = await load(db);
      if (turn.current === mine && !waiting.current) put(next);
    } catch { if (turn.current === mine) setFailed(true); }
  }, [put]);
  useEffect(() => { reload(); return () => { turn.current++; }; }, [reload, me.id]);

  // The work once every save is finished, read again first when asked.
  const fresh = useCallback(async (read) => { await queue.current; if (read) await reload(); return latest.current; }, [reload]);

  // One at a time, then a fresh read once nothing is left to save. Resolves to true when it was saved.
  const line = useCallback((job, failed) => {
    waiting.current++;
    const done = queue.current.then(async () => {
      let ok = true;
      try { await job(); } catch { ok = false; failed?.(); }
      waiting.current--;
      if (!waiting.current) reload();
      return ok;
    });
    queue.current = done;
    return done;
  }, [reload]);

  const write = useCallback((id, show, job) => {
    const before = latest.current.tasks.find((t) => t.id === id);
    patch(id, show);
    return line(async () => patch(id, await job()), () => patch(id, before));
  }, [patch, line]);

  // Returns { saved, undo }.
  const act = useCallback((action) => {
    const old = latest.current.tasks.find((t) => t.id === action.id), values = change(action);
    const moves = action.type === 'assign' && old.waiting_on && old.waiting_on === old.owner_id;
    const show = { ...values, ...(moves && { waiting_on: action.to }), ...(action.type === 'done' && { done_at: latest.current.now }) };
    return { saved: write(old.id, show, () => save(db, old.id, values)), undo: () => write(old.id, old, () => restore(db, old)) };
  }, [write]);

  const add = useCallback((values) => line(async () => {
    const task = await insert(db, values);
    put({ ...latest.current, tasks: [...latest.current.tasks, task] });
  }), [line, put]);

  return { raw, failed: failed && !raw, reload, fresh, act, add };
}
