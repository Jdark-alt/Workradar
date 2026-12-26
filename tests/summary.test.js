import { beforeAll, describe, expect, it } from 'vitest';
import { readWorkbook } from '../scripts/workbook.mjs';
import { ask, mark, writtenBy } from '../src/lib/summary.js';

let raw;
const who = (id) => raw.people.find((p) => p.id === id);
const sees = (id) => { // what the access rules return for a team member
  const tasks = raw.tasks.filter((t) => t.owner_id === id || t.waiting_on === id || raw.waiting.some((w) => w.task_id === t.id && w.person_id === id));
  return { ...raw, tasks, waiting: raw.waiting.filter((w) => tasks.some((t) => t.id === w.task_id)) };
};
const set = (id, values) => ({ ...raw, tasks: raw.tasks.map((t) => (t.id === id ? { ...t, ...values } : t)) });
beforeAll(async () => {
  const rows = await readWorkbook('data/WorkRadar demo data.xlsx', '2026-12-28');
  raw = { people: rows.people, tasks: rows.tasks, waiting: rows.task_waiting, settings: rows.settings, now: rows.settings.demo_now };
});

describe('the summary on screen', () => {
  it('is written from the same facts for a person and their manager', () => {
    for (const id of ['rohan', 'priya', 'kabir', 'sana']) expect(mark(sees(id), who(id), id)).toBe(mark(raw, who('ananya'), id));
  });
  it('is out of date only when work it covers has changed', () => {
    const now = (r, id) => mark(r, who('ananya'), id);
    const done = set('WR-107', { status: 'done', done_at: raw.now });
    expect(now(done, 'rohan')).not.toBe(now(raw, 'rohan'));
    expect(now(done, null)).not.toBe(now(raw, null));
    expect(now(done, 'kabir')).toBe(now(raw, 'kabir'));
    expect(now(set('WR-107', { planned_for: '2026-12-30' }), 'rohan')).toBe(now(raw, 'rohan'));
    expect(now({ ...raw, tasks: [...raw.tasks].reverse() }, null)).toBe(now(raw, null));
  });
  it('says who wrote it, and why when it was not Claude', () => {
    expect(writtenBy({ by: 'ai' }, ' from 29 open items')).toBe('Written by Claude from 29 open items');
    expect(writtenBy({ by: 'rules', reason: 'off' })).toBe('Written by the ranking rules, because Claude is switched off');
    expect(writtenBy({ by: 'rules', reason: 'budget' })).toBe('Written by the ranking rules, because the AI budget is used up');
    expect(writtenBy({ by: 'rules', reason: 'new reason' })).toBe('Written by the ranking rules');
  });
  it('gives a clear error instead of a broken answer', async () => {
    const client = (reply) => ({ functions: { invoke: async () => reply } });
    await expect(ask(client({ error: { message: 'no' } }), null)).rejects.toThrow('no');
    await expect(ask(client({ data: { hello: 1 } }), null)).rejects.toThrow('Not a summary');
    expect(await ask(client({ data: { by: 'ai', headline: 'H', sentences: [] } }), null)).toMatchObject({ headline: 'H' });
  });
});
