// POST { "person_id": "kabir" } for one person, or { "person_id": null } for the team briefing.
// Secrets: ANTHROPIC_API_KEY, and optionally AI_BUDGET_USD (default 0.50).
import { withSupabase } from 'npm:@supabase/server@^1'
import { askHaiku, summarise } from '../_shared/summary.js'

const refuse = (status: number, error: string) => Response.json({ error }, { status })

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') return refuse(405, 'Use POST')
    const { person_id = null } = await req.json().catch(() => ({}))
    const db = ctx.supabase // follows the caller's own access rules
    const admin = ctx.supabaseAdmin // bypasses them: used only for saved summaries and the cost log

    const [people, tasks, waiting, settings] = await Promise.all([
      db.from('people').select('*'), db.from('tasks').select('*'),
      db.from('task_waiting').select('*'), db.from('settings').select('*').single(),
    ])
    const failed = [people, tasks, waiting, settings].find((r) => r.error)
    if (failed) { console.error(failed.error); return refuse(500, 'Could not read the work') }

    const me = people.data!.find((p) => p.auth_id === ctx.userClaims!.id)
    if (!me) return refuse(403, 'This account is not on a team')
    const person = person_id ? people.data!.find((p) => p.id === person_id) : null
    if (person_id && !person) return refuse(404, 'No such person')
    // A manager may ask about the team or anyone on it. A member may ask only about themselves.
    const manager = me.access === 'manager' ? me : people.data!.find((p) => p.id === me.manager_id)
    const allowed = me.access === 'manager' ? !person || person.id === me.id || person.manager_id === me.id : person?.id === me.id
    if (!allowed || !manager) return refuse(403, 'You can only see your own summary')

    const input = {
      person, manager, people: people.data!, now: settings.data.demo_now ?? new Date().toISOString(), timeZone: settings.data.timezone,
      tasks: tasks.data!.map((t) => ({ ...t, waiting: waiting.data!.filter((w) => w.task_id === t.id).map((w) => w.person_id) })),
    }
    const read = () => {
      const mine = admin.from('summaries').select('*').eq('manager_id', manager.id)
      return (person ? mine.eq('person_id', person.id) : mine.is('person_id', null)).maybeSingle()
    }
    const [saved, calls] = await Promise.all([
      read(),
      admin.from('ai_calls').select('cost_usd'),
    ])
    if (calls.error) return refuse(500, 'Could not check the AI budget')
    const key = Deno.env.get('ANTHROPIC_API_KEY')
    const answer = await summarise(input, {
      saved: saved.data,
      reread: async () => (await read()).data,
      spent: calls.data!.reduce((s, c) => s + Number(c.cost_usd), 0),
      budget: Number(Deno.env.get('AI_BUDGET_USD') ?? 0.5),
      ask: key ? (text: string) => askHaiku(text, { key }) : null,
      log: (row: object) => admin.from('ai_calls').insert({ ...pick(row), person_id: me.id }),
      store: (row: object) => admin.from('summaries').upsert(
        { ...row, manager_id: manager.id, person_id: person?.id ?? null, created_at: new Date().toISOString() }, { onConflict: 'manager_id,person_id' }),
    })
    return Response.json(answer)
  }),
}

// deno-lint-ignore no-explicit-any
const pick = ({ input_tokens, output_tokens, cost_usd }: any) => ({ input_tokens, output_tokens, cost_usd })
