// Turns "WorkRadar demo data.xlsx" into database rows.
import { readSheet } from 'read-excel-file/node';

const STATUS = { 'To do': 'todo', 'In progress': 'in_progress', Done: 'done' };
const IMPACT = { 'A customer cannot use it': 'outage', 'Some customers affected': 'some', Indirect: 'indirect', None: 'none' };
const ACCESS = { Manager: 'manager', 'Team member': 'member' };
const OFFSET = '+05:30'; // India

async function sheet(file, name) {
  const grid = await readSheet(file, name);
  const head = grid[1];
  return grid.slice(2).filter((r) => r.some((c) => c !== null)).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? null])));
}

// demoDay: 'YYYY-MM-DD'. Every day count in the workbook is measured from it.
export async function readWorkbook(file, demoDay) {
  const date = (n) => { const d = new Date(`${demoDay}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const at = (n, time) => (n === null ? null : `${date(n)}T${time}:00${OFFSET}`);
  const must = (map, v, where) => { if (!(v in map)) throw new Error(`${where}: “${v}” is not one of ${Object.keys(map).join(', ')}`); return map[v]; };
  const [people, tasks, messages, waiting, timeline] = await Promise.all(['People', 'Tasks', 'Messages', 'Waiting', 'Timeline'].map((n) => sheet(file, n)));
  const rows = {
    people: people.map((p) => ({ id: p.id, name: p.name, email: p.email, job: p.job, access: must(ACCESS, p.access, `People, ${p.id}`), manager_id: p.manager }))
      .sort((a, b) => (a.manager_id ? 1 : 0) - (b.manager_id ? 1 : 0)),
    settings: { id: true, demo_now: at(0, '16:10'), timezone: 'Asia/Kolkata' },
    tasks: tasks.map((t) => ({
      id: t.id, title: t.title, summary: t.summary ?? '', owner_id: t.owner, created_by: t.source === 'Added by hand' ? t.owner : null, source: t.source,
      status: must(STATUS, t.status, `Tasks, ${t.id}`), due_at: at(t.due_day, t.due_time), planned_for: t.planned_day === null ? null : date(t.planned_day), hours: t.hours,
      impact: must(IMPACT, t.customer_impact, `Tasks, ${t.id}`), waiting_on: t.waiting_on, blocked_since: at(t.blocked_day, t.blocked_time),
      decision_needed: t.decision_needed, done_at: at(t.done_day, t.done_time),
    })),
    task_waiting: waiting.map((w) => ({ task_id: w.task, person_id: w.person })),
    messages: messages.map((m) => ({ id: m.id, source: m.source, sender: m.from, sent_at: at(m.day, m.time), body: m.message, task_id: m.task })),
    events: timeline.map((e) => ({ happened_at: at(e.day, e.time), body: e.event, task_id: e.task, kind: e.kind })),
  };
  const ids = new Set(rows.people.map((p) => p.id)), known = new Set(rows.tasks.map((t) => t.id));
  for (const t of rows.tasks) for (const p of [t.owner_id, t.waiting_on]) if (p && !ids.has(p)) throw new Error(`Tasks, ${t.id}: no such person “${p}”`);
  for (const m of [...rows.messages, ...rows.task_waiting]) if (!known.has(m.task_id)) throw new Error(`No such task “${m.task_id}”`);
  return rows;
}
