// Checks that Supabase, the demo data, both kinds of access and the AI summary work together.
// Usage: npm run check. Changes nothing, apart from one saved AI summary.
import { createClient } from '@supabase/supabase-js';

const env = process.env;
const need = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY', 'DEMO_PASSWORD'].filter((k) => !env[k]);
if (need.length) { console.error(`Missing in .env: ${need.join(', ')}`); process.exit(1); }

let bad = 0;
const step = async (name, fix, run) => {
  try { const note = await run(); console.log(`OK    ${name}${note ? `: ${note}` : ''}`); }
  catch (e) { bad++; console.log(`FAIL  ${name}: ${e.message}\n      Try: ${fix}`); }
};
const expect = (ok, message) => { if (!ok) throw new Error(message); };
const signIn = async (who) => {
  const db = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
  const { error } = await db.auth.signInWithPassword({ email: `${who}@workradar.test`, password: env.DEMO_PASSWORD });
  if (error) throw new Error(`${who} cannot sign in (${error.message})`);
  return db;
};
const count = async (db, table) => { const { data, error } = await db.from(table).select('*'); if (error) throw new Error(error.message); return data.length; };
const summary = async (db, person_id) => {
  const { data, error } = await db.functions.invoke('summary', { body: { person_id } });
  if (error) throw new Error(error.context?.status ? `the function answered ${error.context.status}` : error.message);
  return data;
};

let manager, member;
await step('Manager signs in', 'npm run import, and check the two VITE_SUPABASE values', async () => { manager = await signIn('ananya'); });
await step('Team member signs in', 'npm run import', async () => { member = await signIn('rohan'); });
if (manager && member) {
  await step('Manager sees the whole team', 'npm run import', async () => { const n = await count(manager, 'tasks'); expect(n >= 32, `expected at least 32 tasks, got ${n}`); return `${n} tasks`; });
  await step('Member sees only their own work', 'npx supabase db push --remote. Do not loosen an access rule', async () => {
    const all = await count(manager, 'tasks'), n = await count(member, 'tasks'); expect(n >= 6 && n < all / 2, `expected about 6 tasks, got ${n}`); return `${n} tasks`;
  });
  await step('Member cannot see unowned work', 'npx supabase db push --remote', async () => { const { data } = await member.from('tasks').select('id').eq('id', 'WR-106'); expect(data?.length === 0, 'WR-106 is visible'); });
  await step('Member cannot read the team briefing', 'npx supabase functions deploy summary', async () => {
    const { error } = await member.functions.invoke('summary', { body: { person_id: null } }); expect(error?.context?.status === 403, `expected a refusal, got ${error?.context?.status ?? 'an answer'}`);
  });
  await step('AI summary', 'npx supabase secrets set ANTHROPIC_API_KEY=..., then npx supabase functions deploy summary', async () => {
    const a = await summary(member, 'rohan'); expect(a.by === 'ai', `written by rules, because: ${a.reason}`);
    const b = await summary(manager, 'rohan'); expect(b.headline === a.headline && b.saved, 'the manager got a different summary'); return `“${a.headline}”, and the manager sees the same one`;
  });
}
console.log(bad ? `\n${bad} to fix.` : '\nEverything is connected.');
process.exit(bad ? 1 : 0);
