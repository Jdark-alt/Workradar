// The AI summary for one person, or for the whole team. It never holds up the rest of the page.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { facts, fallback } from '../../supabase/functions/_shared/summary.js';
import { db } from './supabase.js';

// The same rows the summary function reads, in the shape it uses. `id` is null for the team.
export function inputFor(raw, me, id) {
  const person = id ? raw.people.find((p) => p.id === id) : null;
  return {
    person, manager: me.access === 'manager' ? me : raw.people.find((p) => p.id === me.manager_id),
    people: raw.people, now: raw.now, timeZone: raw.settings.timezone,
    tasks: raw.tasks.map((t) => ({ ...t, waiting: raw.waiting.filter((w) => w.task_id === t.id).map((w) => w.person_id) })),
  };
}
// Two equal marks mean a summary would be written from the same facts.
export const mark = (raw, me, id) => { const { now, ...rest } = facts(inputFor(raw, me, id)); return JSON.stringify(rest); };
const rules = (raw, me, id, reason) => ({ by: 'rules', reason, ...fallback(inputFor(raw, me, id)) });

export async function ask(client, id) {
  const { data, error } = await client.functions.invoke('summary', { body: { person_id: id }, timeout: 60000 });
  if (error) throw new Error(error.message);
  if (typeof data?.headline !== 'string' || !Array.isArray(data.sentences)) throw new Error('Not a summary');
  return data;
}

const WHY = { off: 'because Claude is switched off', budget: 'because the AI budget is used up', failed: 'because Claude did not answer', unreachable: 'because the summary service did not answer' };
export const writtenBy = ({ by, reason }, from = '') => (by === 'ai' ? `Written by Claude${from}` : `Written by the ranking rules${WHY[reason] ? `, ${WHY[reason]}` : ''}`);

// The last summary on each page, so going back shows it at once. Kept in memory only, for each account.
const kept = new Map();

// Returns { answer, busy, stale, problem, refresh }. `answer` is null until the first one arrives.
export function useSummary(id, { me, rows, fresh }) {
  const name = `${me.id}/${id ?? 'team'}`;
  const current = useMemo(() => mark(rows, me, id), [rows, me, id]);
  const [state, setState] = useState(() => { const old = kept.get(name); return { ...(old?.mark === current ? old : { answer: null }), busy: true }; });
  const turn = useRef(0);

  const run = useCallback(async (read) => {
    const mine = ++turn.current;
    setState((s) => ({ ...s, busy: true, problem: false }));
    const raw = await fresh(read); // saves first, so the function reads the finished work
    const now = mark(raw, me, id);
    let answer = null;
    try { answer = await ask(db, id); } catch { /* handled below */ }
    if (turn.current !== mine) return;
    setState((s) => {
      // A summary that is already on screen stays there if a new one cannot be fetched.
      const next = answer ? { answer, mark: now } : s.answer ? { answer: s.answer, mark: s.mark, problem: true } : { answer: rules(raw, me, id, 'unreachable'), mark: now };
      return { ...next, busy: false };
    });
    if (answer) kept.set(name, { answer, mark: now });
  }, [fresh, me, id, name]);

  useEffect(() => { if (fresh) run(false); return () => { turn.current++; }; }, [fresh, run]);

  // Without `fresh` the data is only pretend, so the rules write about what is on screen.
  if (!fresh) return { answer: rules(rows, me, id), busy: false, stale: false, problem: false };
  return { answer: state.answer, busy: state.busy, problem: !!state.problem, stale: !state.busy && !!state.answer && state.mark !== current, refresh: () => run(true) };
}
