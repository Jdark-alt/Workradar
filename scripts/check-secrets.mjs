// Checks the values saved on GitHub before the setup button uses them. Prints names, never values.
const env = process.env;
const all = env.JOB === 'Set up everything';
const starts = (name, prefix) => (env[name]?.startsWith(prefix) ? null : `should start with ${prefix}`);

const problems = Object.entries({
  SUPABASE_URL: /^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(env.SUPABASE_URL) ? null : 'should look like https://your-project.supabase.co, with nothing after it',
  SUPABASE_PUBLISHABLE_KEY: starts('SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_'),
  SUPABASE_SECRET_KEY: starts('SUPABASE_SECRET_KEY', 'sb_secret_'),
  DEMO_PASSWORD: env.DEMO_PASSWORD?.length >= 8 ? null : 'should have at least 8 characters',
  ...(env.JOB !== 'Reset the demo' && { SUPABASE_ACCESS_TOKEN: starts('SUPABASE_ACCESS_TOKEN', 'sbp_') }),
  ...(all && { ANTHROPIC_API_KEY: starts('ANTHROPIC_API_KEY', 'sk-ant-') }),
}).filter(([, problem]) => problem).map(([name, problem]) => `${name} ${env[name] ? problem : 'is missing'}`);

const day = env.DEMO_DAY;
if (day && !(/^\d{4}-\d\d-\d\d$/.test(day) && new Date(`${day}T00:00:00Z`).toJSON()?.startsWith(day))) problems.push('The demo day should be a real date, like 2026-12-28');

if (problems.length) { console.error(`To fix:\n${problems.map((p) => `- ${p}`).join('\n')}`); process.exit(1); }
console.log('All saved values look right.');
