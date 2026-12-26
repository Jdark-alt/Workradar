import { beforeAll, describe, expect, it } from 'vitest';
import { readWorkbook } from '../scripts/workbook.mjs';
import { crew, load, personWork, search, view, week } from '../src/lib/work.js';
import { parseLinks, rulesDraft } from '../src/lib/briefing.js';
import { makeClock, snoozeTimes } from '../src/lib/words.js';

let raw, me;
const changed = (id, values) => view({ ...raw, tasks: raw.tasks.map((t) => (t.id === id ? { ...t, ...values } : t)) }, me);
beforeAll(async () => {
  const rows = await readWorkbook('data/WorkRadar demo data.xlsx', '2026-12-28');
  raw = { people: rows.people, tasks: rows.tasks, waiting: rows.task_waiting, messages: rows.messages, events: rows.events.map((e, n) => ({ id: n + 1, ...e })), settings: rows.settings, now: rows.settings.demo_now };
  me = rows.people.find((p) => p.id === 'ananya');
});

describe('the work Ananya sees', () => {
  it('has 29 open, with the right top three', () => {
    const { open, done } = view(raw, me);
    expect(open).toHaveLength(29);
    expect(done).toHaveLength(3);
    expect(open.slice(0, 3).map((t) => [t.id, t.score])).toEqual([['WR-101', 77], ['WR-102', 70], ['WR-103', 61]]);
  });
  it('lists blocked people, longest wait first', () => {
    const v = view(raw, me);
    expect(v.blocked.map((t) => `${t.waiting.map(v.call).join(', ')} ${v.time.waited(t.blocked_since)} ${v.call(t.waiting_on)}`)).toEqual(['Kabir 29 h Arjun', 'Priya 27 h Rohan', 'Rohan, Priya 26 h You', 'Dev, Sana 4 h You', 'Sana 2 h You']);
  });
  it('shows today’s events in order', () => {
    const v = view(raw, me);
    expect(v.events.map((e) => v.time.clock(e.happened_at))).toEqual(['9:40 AM', '11:20 AM', '11:45 AM', '12:10 PM', '1:42 PM', '3:10 PM']);
  });
  it('snoozed work leaves the feed but still blocks people, and returns when its time comes', () => {
    const asleep = changed('WR-101', { status: 'snoozed', snoozed_until: '2026-12-28T18:00:00+05:30' });
    expect(asleep.open).toHaveLength(28);
    expect(asleep.snoozed).toHaveLength(1);
    expect(asleep.blocked.some((t) => t.id === 'WR-101')).toBe(true);
    expect(changed('WR-101', { status: 'snoozed', snoozed_until: '2026-12-28T16:00:00+05:30' }).open[0].id).toBe('WR-101');
  });
});

describe('one person’s work', () => {
  const as = (id) => raw.people.find((p) => p.id === id);
  const seenBy = (id) => (id === 'ananya' ? view(raw, me) : view({ ...raw, tasks: raw.tasks.filter((t) => t.owner_id === id || t.waiting_on === id || raw.waiting.some((w) => w.task_id === t.id && w.person_id === id)) }, as(id)));
  const ids = (w) => Object.fromEntries(Object.entries(w).map(([k, v]) => [k, Array.isArray(v) ? v.map((t) => t.id) : v]));
  it('sorts Rohan’s five open tasks into today and later, with who waits for whom', () => {
    expect(ids(personWork(seenBy('rohan'), 'rohan'))).toEqual({ waitingOn: ['WR-107'], waitingFor: ['WR-102'], today: ['WR-101'], later: ['WR-107', 'WR-113', 'WR-114', 'WR-115'], done: [], hours: 9 });
  });
  it('is the same for the manager and for each person', () => {
    for (const { id } of raw.people.filter((p) => p.manager_id)) expect(ids(personWork(view(raw, me), id))).toEqual(ids(personWork(seenBy(id), id)));
  });
  it('keeps snoozed and unplanned work in later, unless it is due today', () => {
    const later = (values) => ids(personWork(changed('WR-101', values), 'rohan')).later.includes('WR-101');
    expect(later({ status: 'snoozed', snoozed_until: '2026-12-29T09:00:00+05:30' })).toBe(true);
    expect(later({ planned_for: null })).toBe(false);
    expect(later({ planned_for: null, due_at: '2026-12-30T09:00:00+05:30' })).toBe(true);
  });
});

describe('the team', () => {
  const rows = (v) => crew(v).map((c) => [c.person.name.split(' ')[0], c.doing?.id, c.stuck.map((t) => t.id).join(' '), c.hours, c.next && v.time.short(c.next.due_at)]);
  it('has seven people, blocked first and then by name', () => {
    expect(rows(view(raw, me))).toEqual([
      ['Dev', 'WR-125', 'WR-103', 4.5, 'Tomorrow, 10:00 AM'],
      ['Kabir', 'WR-110', 'WR-104', 10.5, 'Due Wednesday'],
      ['Priya', 'WR-116', 'WR-102 WR-107', 8, 'Due Wednesday'],
      ['Rohan', 'WR-101', 'WR-102', 9, 'Due 5:30 PM'],
      ['Sana', 'WR-127', 'WR-101 WR-103', 7.5, 'Tomorrow, 10:00 AM'],
      ['Arjun', 'WR-129', '', 10, 'Due 7:00 PM'],
      ['Meera', 'WR-105', '', 8.5, 'Overdue'],
    ]);
  });
  it('keeps the order when someone finishes or takes on work', () => {
    const names = (v) => rows(v).map((r) => r[0]);
    expect(names(changed('WR-105', { status: 'done', done_at: raw.now }))).toEqual(names(view(raw, me)));
    expect(names(changed('WR-129', { owner_id: 'meera' }))).toEqual(names(view(raw, me)));
  });
  it('moves someone down once nobody is holding them up', () => {
    expect(rows(changed('WR-104', { status: 'done', done_at: raw.now })).map((r) => r[0])).toEqual(['Dev', 'Priya', 'Rohan', 'Sana', 'Arjun', 'Kabir', 'Meera']);
  });
});

describe('the planner', () => {
  const plan = (values) => { const { days, later, unplanned } = week(changed('WR-114', values), 'rohan'), ids = (xs) => xs.map((t) => t.id); return { days: days.map((d) => `${d.name}: ${d.hours} h, ${ids(d.tasks).join(' ')}`), later: ids(later), unplanned: ids(unplanned) }; };
  it('shows five days from the demo day', () => {
    expect(plan({})).toEqual({ days: ['Today: 1 h, WR-101', 'Tomorrow: 6 h, WR-107 WR-113 WR-114', 'Wednesday: 2 h, WR-115', 'Thursday: 0 h, ', 'Friday: 0 h, '], later: [], unplanned: [] });
  });
  it('never loses a task, whatever day it has', () => {
    expect(plan({ planned_for: null }).unplanned).toEqual(['WR-114']);
    expect(plan({ planned_for: '2027-01-02' }).later).toEqual(['WR-114']);
    expect(plan({ planned_for: '2026-12-20' }).days[0]).toBe('Today: 4 h, WR-101 WR-114');
  });
  it('names days around today, and others by date', () => {
    const { time } = view(raw, me);
    expect(['2026-12-27', '2026-12-28', '2026-12-29', '2027-01-03', '2027-01-04', '2026-12-20'].map((d) => time.dayName(time.daysTo(d)))).toEqual(['Yesterday', 'Today', 'Tomorrow', 'Sunday', '4 Jan', '20 Dec']);
  });
});

describe('search', () => {
  const ids = (q, source) => search(view(raw, me), q, source).map((r) => r.task.id);
  it('finds work, people and messages', () => {
    expect(ids('brightcart')).toHaveLength(4);
    expect(ids('orders are stuck')).toEqual(['WR-101']);
  });
  it('can be limited to one tool', () => expect(ids('brightcart', 'Slack')).toEqual([]));
  it('returns nothing for an empty search', () => expect(ids('   ')).toEqual([]));
});

describe('times', () => {
  const time = makeClock('2026-12-28T16:10:00+05:30', 'Asia/Kolkata');
  it('uses the demo clock and its time zone', () => {
    expect(time.clock(time.now)).toBe('4:10 PM');
    expect(time.due('2026-12-28T17:30:00+05:30')).toBe('Due 5:30 PM');
    expect(time.due('2026-12-29T00:10:00+05:30')).toBe('Due tomorrow, 12:10 AM');
    expect(time.due('2026-12-27T17:00:00+05:30')).toBe('Overdue since yesterday, 5:00 PM');
    expect(time.due('2027-01-01T17:00:00+05:30')).toBe('Due in 4 days');
  });
  it('says when things are due in few words', () => {
    expect(['28T17:30', '28T09:00', '29T15:00', '30T12:00'].map((t) => time.short(`2026-12-${t}:00+05:30`))).toEqual(['Due 5:30 PM', 'Overdue', 'Tomorrow, 3:00 PM', 'Due Wednesday']);
    expect(time.short('2027-01-12T12:00:00+05:30')).toBe('Due 12 Jan');
  });
  it('reads a date from a form in the team’s time zone', () => {
    expect(time.date(0)).toBe('2026-12-28');
    expect(time.moment('2026-12-29', '17:00')).toBe('2026-12-29T11:30:00.000Z');
  });
  it('snoozes to real moments', () => {
    expect(snoozeTimes(time).map(([, t]) => time.until(t))).toEqual(['Snoozed until 6:00 PM', 'Snoozed until tomorrow, 9:00 AM', 'Snoozed until 4 Jan, 9:00 AM']);
    expect(snoozeTimes(makeClock('2026-12-28T19:00:00+05:30', 'Asia/Kolkata')).map(([l]) => l)).toEqual(['Tomorrow morning', 'Next week']);
  });
  it('allows for clocks that change in summer', () => expect(makeClock('2026-07-01T12:00:00Z', 'Europe/London').at(0, 18)).toBe('2026-07-01T17:00:00.000Z'));
});

describe('text from AI and templates', () => {
  it('shows an unknown link as plain text', () => expect(parseLinks('[[WR-999|x]]', new Set(['WR-101']))).toEqual([{ text: 'x' }]));
  it('the template draft never claims an approval', () => {
    const v = view(raw, me);
    expect(rulesDraft(v.open[0], v)).toMatch(/^Rohan, .*Sana can’t move/);
    expect(rulesDraft(v.open[0], v)).not.toMatch(/approved/i);
  });
});

describe('loading', () => {
  const client = (broken) => ({ from: (table) => {
    const q = { select: () => q, order: () => q, limit: () => q, single: async () => ({ data: { demo_now: null, timezone: 'Asia/Kolkata' } }), then: (yes) => yes(table === broken ? { error: { message: 'down' } } : { data: [] }) };
    return q;
  } });
  it('fails as a whole when one table cannot be read', () => expect(load(client('messages'))).rejects.toThrow('down'));
  it('uses the real time when the demo clock is off', async () => expect(Math.abs(new Date((await load(client())).now) - Date.now())).toBeLessThan(5000));
});
