// Fills Supabase from the workbook and creates the demo sign-ins. Running it again resets the demo.
// Usage: node --env-file=.env scripts/import-data.mjs
import { createClient } from '@supabase/supabase-js';
import { fileURLToPath } from 'node:url';
import { readWorkbook } from './workbook.mjs';

const { SUPABASE_URL, SUPABASE_SECRET_KEY, DEMO_PASSWORD } = process.env;
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY || !DEMO_PASSWORD) { console.error('Set SUPABASE_URL, SUPABASE_SECRET_KEY and DEMO_PASSWORD in .env first.'); process.exit(1); }
const db = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const ok = ({ data, error }, what) => { if (error) throw new Error(`${what}: ${error.message}`); return data; };

const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
const file = fileURLToPath(new URL('../data/WorkRadar demo data.xlsx', import.meta.url));
const rows = await readWorkbook(file, process.argv[2] ?? today);

const users = ok(await db.auth.admin.listUsers({ perPage: 1000 }), 'List sign-ins').users;
for (const p of rows.people) {
  const have = users.find((u) => u.email === p.email);
  p.auth_id = have
    ? ok(await db.auth.admin.updateUserById(have.id, { password: DEMO_PASSWORD }), `Update ${p.email}`).user.id
    : ok(await db.auth.admin.createUser({ email: p.email, password: DEMO_PASSWORD, email_confirm: true }), `Create ${p.email}`).user.id;
}
// Clear old demo rows. Deleting tasks also deletes their messages, events and waiting rows.
ok(await db.from('summaries').delete().gt('id', 0), 'Clear summaries');
ok(await db.from('tasks').delete().neq('id', ''), 'Clear tasks');
for (const t of ['people', 'settings', 'tasks', 'task_waiting', 'messages']) ok(await db.from(t).upsert(rows[t]), `Fill ${t}`);
ok(await db.from('events').insert(rows.events), 'Fill events');
console.log(`Done: ${rows.people.length} people, ${rows.tasks.length} tasks, ${rows.messages.length} messages. The demo day is ${process.argv[2] ?? today}.`);
