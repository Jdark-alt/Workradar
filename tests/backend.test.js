import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { readWorkbook } from '../scripts/workbook.mjs';
import { rank } from '../supabase/functions/_shared/priority.js';
import { MAX_TOKENS, askHaiku, check, cost, facts, fallback, prompt, summarise } from '../supabase/functions/_shared/summary.js';
import { empty, view } from '../src/lib/store.js';
import { change, restore, save } from '../src/lib/work.js';

let db, rows;
const uid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
// Runs a query as a signed-in person, then always rolls back.
const as = async (person, ...queries) => {
  const id = rows.people.find((p) => p.id === person)?.auth_id ?? uid(999);
  await db.exec(`begin; set local role authenticated; set local "request.jwt.claim.sub" = '${id}'`);
  try { let r; for (const q of queries) r = await db.query(q); return r.rows; } finally { await db.exec('rollback'); }
};

beforeAll(async () => {
  rows = await readWorkbook('data/WorkRadar demo data.xlsx', '2026-12-28');
  db = new PGlite();
  // Stand-ins for what Supabase provides.
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated, service_role; grant execute on function auth.uid() to authenticated;`);
  for (const f of readdirSync('supabase/migrations').filter((n) => n.endsWith('.sql')).sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  rows.people.forEach((p, n) => { p.auth_id = uid(n + 1); });
  for (const p of [...rows.people, { auth_id: uid(999) }]) await db.query('insert into auth.users values ($1)', [p.auth_id]);
  const fill = async (table, list) => { for (const r of list) { const k = Object.keys(r); await db.query(`insert into ${table} (${k}) values (${k.map((_, i) => `$${i + 1}`)})`, Object.values(r)); } };
  await fill('people', rows.people); await fill('settings', [rows.settings]);
  for (const t of ['tasks', 'task_waiting', 'messages', 'events']) await fill(t, rows[t]);
}, 60000);

describe('who can see what', () => {
  it('the manager sees all 32 tasks and 43 messages', async () => {
    expect(await as('ananya', 'select id from tasks')).toHaveLength(32);
    expect(await as('ananya', 'select id from messages')).toHaveLength(43);
  });
  it('a member sees only work they own, block or wait for', async () => {
    const ids = (await as('kabir', 'select id from tasks order by id')).map((r) => r.id);
    expect(ids).toEqual(['WR-104', 'WR-110', 'WR-122', 'WR-123']);
    const about = (await as('kabir', 'select distinct task_id from messages')).map((r) => r.task_id);
    expect(about.every((t) => ids.includes(t))).toBe(true);
  });
  it('Rohan sees his five open tasks and the one he waits for', async () => {
    expect((await as('rohan', 'select id from tasks order by id')).map((r) => r.id)).toEqual(['WR-101', 'WR-102', 'WR-107', 'WR-113', 'WR-114', 'WR-115']);
  });
  it('a manager can undo an assignment back to no owner', async () => {
    expect(await as('ananya', `update tasks set owner_id = 'priya' where id = 'WR-106'`, `update tasks set owner_id = null where id = 'WR-106' returning owner_id`)).toEqual([{ owner_id: null }]);
  });
  it('work with no owner is visible to the manager only', async () => {
    expect(await as('ananya', `select id from tasks where id = 'WR-106'`)).toHaveLength(1);
    expect(await as('priya', `select id from tasks where id = 'WR-106'`)).toHaveLength(0);
  });
  it('an account that is not on the team sees nothing', async () => {
    for (const t of ['people', 'tasks', 'messages', 'events', 'settings']) expect(await as('stranger', `select * from ${t}`)).toHaveLength(0);
  });
  it('nobody can read the AI cost log from the browser', () => expect(as('ananya', 'select * from ai_calls')).rejects.toThrow(/permission denied/));
});

describe('who can change what', () => {
  it('a member can finish their own task, and it is logged', async () => {
    const r = await as('kabir', `update tasks set status = 'done' where id = 'WR-110'`, `select body, kind from events where actor_id = 'kabir'`);
    expect(r).toEqual([{ body: 'Kabir finished “Reports page takes eight seconds to load”', kind: 'done' }]);
  });
  it('a member cannot change someone else’s task, even one they can see', async () => {
    expect(await as('kabir', `update tasks set status = 'done' where id = 'WR-104' returning id`)).toHaveLength(0);
  });
  it('a member cannot hand off work or raise its impact', async () => {
    await expect(as('kabir', `update tasks set owner_id = 'arjun' where id = 'WR-110'`)).rejects.toThrow(/Only a manager/);
    await expect(as('kabir', `update tasks set impact = 'outage' where id = 'WR-110'`)).rejects.toThrow(/Only a manager/);
  });
  it('a member can add work for themselves but not for others', async () => {
    const add = (who, impact) => `insert into tasks (title, owner_id, created_by, due_at, impact) values ('New', '${who}', 'kabir', now(), '${impact}') returning id, impact, source`;
    expect(await as('kabir', add('kabir', 'outage'))).toEqual([{ id: expect.stringMatching(/^WR-2\d\d$/), impact: 'none', source: 'Added by hand' }]);
    await expect(as('kabir', add('arjun', 'none'))).rejects.toThrow(/row-level security/);
  });
  it('the manager can assign work, and a wait moves to the new owner', async () => {
    const r = await as('ananya', `update tasks set owner_id = 'meera' where id = 'WR-107' returning owner_id, waiting_on`);
    expect(r).toEqual([{ owner_id: 'meera', waiting_on: 'meera' }]);
    expect(await as('ananya', `update tasks set owner_id = 'priya' where id = 'WR-106' returning owner_id`)).toHaveLength(1);
  });
  it('assigning and undoing it both read well in the timeline', async () => {
    const r = await as('ananya', `update tasks set owner_id = 'priya' where id = 'WR-106'`, `update tasks set owner_id = null where id = 'WR-106'`, `select body from events where actor_id = 'ananya' order by id`);
    expect(r.map((e) => e.body)).toEqual(['Ananya gave Priya “Invoice PDFs show the wrong tax for three accounts”', 'Ananya removed the owner from “Invoice PDFs show the wrong tax for three accounts”']);
  });
  it('nobody can make themselves a manager', () => expect(as('kabir', `update people set access = 'manager' where id = 'kabir'`)).rejects.toThrow(/permission denied/));
});

// The app's own save and undo, run against the real rules. Everything is rolled back.
describe('saving and undoing from the app', () => {
  const write = async (table, values, id) => {
    const k = Object.keys(values);
    const sets = k.map((c, i) => `${c} = $${i + 1}`).join(', ');
    try { return { data: (await db.query(`update ${table} set ${sets} where id = $${k.length + 1} returning *`, [...Object.values(values), id])).rows }; } catch (error) { return { error }; }
  };
  const client = { from: (table) => ({ update: (values) => ({ eq: (_, id) => ({ select: () => write(table, values, id) }) }) }) };
  const session = async (person, job) => {
    await db.exec(`begin; set local role authenticated; set local "request.jwt.claim.sub" = '${rows.people.find((p) => p.id === person).auth_id}'`);
    try { return await job(); } finally { await db.exec('rollback'); }
  };
  const get = async (id) => (await db.query('select * from tasks where id = $1', [id])).rows[0];
  const undone = (id, action) => session('ananya', async () => {
    const old = await get(id);
    expect(await save(client, id, change(action))).not.toEqual(old);
    await restore(client, old);
    expect(await get(id)).toEqual(old);
  });
  it('undoes finishing, snoozing and assigning exactly', async () => {
    await undone('WR-101', { type: 'done' });
    await undone('WR-101', { type: 'snooze', until: '2026-12-28T12:30:00.000Z' });
    await undone('WR-106', { type: 'assign', to: 'priya' });
    await undone('WR-107', { type: 'assign', to: 'meera' });
    await undone('WR-107', { type: 'plan', date: '2026-12-31' });
    await undone('WR-107', { type: 'plan', date: null });
  });
  it('undoing work you gave yourself leaves the wait with you', () => undone('WR-101', { type: 'assign', to: 'ananya' }));
  it('undoing “bring back” keeps the time it was really finished', () => undone(rows.tasks.find((t) => t.status === 'done').id, { type: 'reopen' }));
  it('says so when the rules refuse a change', async () => {
    await expect(session('kabir', () => save(client, 'WR-104', { status: 'done' }))).rejects.toThrow('No task was changed');
    await expect(session('kabir', () => save(client, 'WR-110', { owner_id: 'arjun' }))).rejects.toThrow(/Only a manager/);
  });
});

const input = (person) => ({
  person: person ? rows.people.find((p) => p.id === person) : null, manager: rows.people.find((p) => p.id === 'ananya'), people: rows.people, now: rows.settings.demo_now, timeZone: 'Asia/Kolkata',
  tasks: rows.tasks.map((t) => ({ ...t, waiting: rows.task_waiting.filter((w) => w.task_id === t.id).map((w) => w.person_id) })),
});

describe('ranking from the database', () => {
  it('gives the original items the same scores as the first version, and keeps the top six', () => {
    const ranked = rank(input().tasks.filter((t) => t.status !== 'done'), { now: rows.settings.demo_now, viewer: 'ananya' });
    const old = view(empty).open;
    for (const o of old) expect([o.id, ranked.find((t) => t.id === o.id).score]).toEqual([o.id, o.score]);
    expect(ranked.slice(0, 6).map((t) => t.id)).toEqual(old.slice(0, 6).map((t) => t.id));
  });
});

describe('AI summaries', () => {
  const good = { text: '{"headline":"H","sentences":["Doing [[WR-110|the reports page]]."]}', usage: { input_tokens: 1000, output_tokens: 300 } };
  const run = (over = {}, inp = input('kabir')) => { const seen = { asked: 0, stored: [], logged: [] }; return summarise(inp, { saved: null, spent: 0, budget: 0.5, pause: async () => {}, ask: async () => { seen.asked++; return good; }, store: async (r) => seen.stored.push(r), log: async (r) => seen.logged.push(r), ...over }).then((r) => ({ r, seen })); };
  it('a person’s prompt holds their work and nobody else’s', () => {
    const p = prompt(input('kabir'));
    expect(p).toContain('WR-110'); expect(p).toContain('WR-104'); expect(p).not.toContain('WR-129');
  });
  it('a person’s summary uses names, because the manager reads the same words', () => {
    expect(prompt(input('rohan'))).toContain('Never write "you" or "your"'); expect(prompt(input())).toContain('Speak to them as "you"');
  });
  it('drops sentences that link to a task that does not exist', () => {
    expect(check('{"headline":"H","sentences":["A [[WR-110|x]].","B [[WR-999|y]].","C"]}', input().tasks).sentences).toEqual(['A [[WR-110|x]].']);
  });
  it('saves a good answer with its cost, then reuses it for free', async () => {
    const a = await run();
    expect(a.r.by).toBe('ai'); expect(a.seen.logged[0].cost_usd).toBeCloseTo(0.00025, 8);
    const b = await run({ saved: a.seen.stored[0] });
    expect(b.r.saved).toBe(true); expect(b.seen.asked).toBe(0);
  });
  it('uses rules when AI is off, over budget, broken or wrong', async () => {
    const reasons = [];
    for (const o of [{ ask: null }, { spent: 0.5 }, { ask: async () => { throw new Error('down'); } }, { ask: async () => ({ ...good, text: 'sorry' }) }]) { const { r } = await run(o); expect(r.by).toBe('rules'); expect(r.sentences.length).toBeGreaterThan(0); reasons.push(r.reason); }
    expect(reasons).toEqual(['off', 'budget', 'failed', 'failed']);
  });
  it('tries once more after a brief fault or a bad answer, and counts both costs', async () => {
    for (const first of [async () => { throw new Error('busy'); }, async () => ({ ...good, text: 'sorry' }), async () => ({ ...good, stop: 'max_tokens' })]) {
      let n = 0; const { r, seen } = await run({ ask: async () => (n++ ? good : first()) });
      expect([r.by, n, seen.stored.length]).toEqual(['ai', 2, 1]);
    }
    let n = 0; const { seen } = await run({ ask: async () => { n++; return { ...good, text: 'sorry' }; } });
    expect([n, seen.logged.length, seen.stored.length]).toEqual([2, 2, 0]);
  });
  it('two people asking at once read the same words', async () => {
    const one = (await run()).seen.stored[0], theirs = { ...one, headline: 'Theirs' };
    const { r, seen } = await run({ reread: async () => theirs });
    expect([r.headline, r.by, seen.stored.length]).toEqual(['Theirs', 'ai', 0]);
    expect((await run({ reread: async () => ({ ...theirs, input_hash: 'old' }) })).r.headline).toBe('H');
    expect((await run({ reread: async () => theirs, ask: async () => { throw new Error('down'); } })).r.headline).toBe('Theirs');
  });
  it('does not try again when the key or the request is wrong', async () => {
    let n = 0; const send = (status) => async () => { n++; return { ok: false, status }; };
    for (const [status, tries] of [[401, 1], [400, 1], [429, 2], [529, 2]]) { n = 0; const { r } = await run({ ask: (t) => askHaiku(t, { key: 'k', send: send(status) }) }); expect([status, n, r.reason]).toEqual([status, tries, 'failed']); }
  });
  it('gives the same facts whatever order the rows arrive in', () => {
    const a = input('rohan'), b = { ...a, tasks: [...a.tasks].reverse().map((t) => ({ ...t, waiting: [...t.waiting].reverse() })) };
    expect(prompt(b)).toBe(prompt(a));
  });
  it('keeps snoozed work apart until its time comes', () => {
    const f = (until) => { const i = input(); return facts({ ...i, tasks: i.tasks.map((t) => (t.id === 'WR-101' ? { ...t, status: 'snoozed', snoozed_until: until } : t)) }); };
    const asleep = f('2026-12-28T18:00:00+05:30'), back = f('2026-12-28T16:00:00+05:30');
    expect([asleep.open[0].id, asleep.snoozed.map((t) => t.id)]).toEqual(['WR-102', ['WR-101']]);
    expect([back.open[0].id, back.open[0].status, back.snoozed]).toEqual(['WR-101', 'todo', []]);
  });
  it('the fallback works for everyone and passes the same check', () => {
    for (const p of [null, ...rows.people.map((x) => x.id)]) { const f = fallback(input(p)); expect(() => check(JSON.stringify(f), input().tasks)).not.toThrow(); }
    expect(fallback(input()).headline).toBe('3 decisions from you would unblock 4 people');
  });
  it('calls Haiku 5.5 with the key in a header', async () => {
    let sent; await askHaiku('hi', { key: 'k', send: async (u, o) => { sent = { u, ...o }; return { ok: true, json: async () => ({ content: [{ type: 'thinking' }, { type: 'text', text: 'x' }], usage: {} }) }; } });
    const body = JSON.parse(sent.body); expect(body.model).toBe('claude-haiku-5-5'); expect(body.output_config.format.type).toBe('json_schema'); expect(sent.headers['x-api-key']).toBe('k');
  });
  it('costs well under a tenth of a cent', () => { const est = cost({ input_tokens: prompt(input()).length / 2.5, output_tokens: MAX_TOKENS }); console.log('team prompt chars', prompt(input()).length, 'kabir', prompt(input('kabir')).length, 'worst cost', est); expect(est).toBeLessThan(0.002); });
});
