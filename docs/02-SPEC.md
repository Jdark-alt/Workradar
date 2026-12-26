# WorkRadar: build spec, version 3

This is the full brief for Claude Code. Follow it from top to bottom. It says what to build, what is already done, how the services connect, and how to prove each step works.

Other sources: `docs/WorkRadar PRD.pdf` for why, `docs/design/` for how it looks, and the [Figma file](https://www.figma.com/design/sAVuHnRLts1mcftPKV8VJU) for the same screens as editable layers. If they disagree, this file wins.

## 1. The product
Team members get one to-do list built from Slack, Jira, GitHub, email and tasks they add. Their manager sees what needs attention, who is blocked, and what each person is doing, with a short AI summary.

The messages are demo data from an Excel workbook. The app says so. It never claims to be connected to real accounts.

## 2. How everything connects

```
data/WorkRadar demo data.xlsx
        |  npm run import (your computer, secret key)
        v
Supabase: sign-in + database + access rules  <----  React app on GitHub Pages (publishable key)
        ^                                                |
        |  reads as the signed-in person                 |  functions.invoke('summary')
        +------- Supabase function "summary" <-----------+
                        |  Claude key, stored as a Supabase secret
                        v
                 Claude Haiku 5.5

GitHub holds the code. Each push runs the tests, and GitHub Pages shows the main branch.
```

| Setting | Where it goes | Secret? |
|---|---|---|
| `VITE_SUPABASE_URL` | `.env`. For the live app, the GitHub secret `SUPABASE_URL` | No |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `.env`. For the live app, the GitHub secret `SUPABASE_PUBLISHABLE_KEY` | No. Access rules protect the data |
| `VITE_DEMO_PASSWORD` | `.env`. For the live app, the GitHub secret `DEMO_PASSWORD` | No. It opens the made-up demo accounts only |
| `SUPABASE_URL` | `.env` | No |
| `SUPABASE_SECRET_KEY` | `.env`, or a GitHub secret for the setup button | **Yes** |
| `DEMO_PASSWORD` | `.env`, or a GitHub secret. Same value as `VITE_DEMO_PASSWORD` | No |
| `ANTHROPIC_API_KEY` | Supabase secret. Also a GitHub secret while the setup button runs, then deleted there | **Yes** |
| `SUPABASE_ACCESS_TOKEN` | GitHub secret, only for the setup button. Deleted after setup | **Yes** |
| `AI_BUDGET_USD` | Supabase secret, optional. Default `0.50` | No |

## 3. What already exists
| Part | State |
|---|---|
| `src/` | Working single-user app: dashboard, feed, details, search. Reads mock data from `src/data/seed.js` |
| `supabase/migrations/0001_workradar.sql` | All tables and access rules. Tested in local Postgres, and running on Supabase |
| `supabase/functions/summary/` | AI summary function. Deployed. After changing it, run “Update the summary function” |
| `supabase/functions/_shared/` | Ranking, prompt, answer check and fallback, shared by the function and the app |
| `data/WorkRadar demo data.xlsx` | 8 people, 32 tasks, 43 messages. The only source of demo data |
| `scripts/import-data.mjs` | Creates the 8 sign-ins and fills Supabase. **Not yet run on Supabase** |
| `scripts/check-setup.mjs` | Tests the whole chain: sign-in, access, data and AI |
| `tests/` | 37 tests, all passing. GitHub runs them on every push |

**The job:** connect the app to the database, add sign-in, and add the new screens. Do not rebuild what works. The first real run on Supabase may show small problems. Fix them at the cause and add a test.

## 4. Setup
The project owner does the steps marked **Owner**. They need an account or a secret. Claude Code can do the rest.

1. **Owner:** create an empty GitHub repository. Put the contents of this folder in it and push to `main`. The Actions tab should show a green tick.
2. **Owner:** create a Supabase project. Under API keys, find the project URL, the publishable key and the secret key.
3. **Owner:** copy `.env.example` to `.env` and fill it in. Choose a demo password you use nowhere else. Never paste keys into a chat or a commit.
4. **Owner:** `npx supabase login`, then `npx supabase link` and choose the project.
5. `npx supabase db push --remote` creates the tables and access rules. Without `--remote` it changes a local database, not the project.
6. `npm run import` prints `Done: 8 people, 32 tasks, 43 messages`.
7. **Owner:** `npx supabase secrets set ANTHROPIC_API_KEY=your-key`.
8. `npx supabase functions deploy summary`.
9. `npm run check` ends with `Everything is connected.` **Do not start on screens until it does.**

**Without a terminal.** The owner chose this way. It replaces steps 3 to 9.

1. **Owner:** on GitHub, under Settings, Secrets and variables, Actions, save six repository secrets: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_ACCESS_TOKEN`, `DEMO_PASSWORD` and `ANTHROPIC_API_KEY`.
2. **Owner:** under Actions, open “Set up Supabase” and run “Set up everything”. It works once `.github/workflows/supabase.yml` is on `main`.
3. The last step of the run ends with `Everything is connected.`
4. **Owner:** delete the access token in Supabase, and `SUPABASE_ACCESS_TOKEN` and `ANTHROPIC_API_KEY` on GitHub. “Reset the demo” does not need them. “Update the summary function” needs only `SUPABASE_ACCESS_TOKEN`, and leaves the demo data alone.

If Claude Code runs in the cloud, it may not be able to reach Supabase. Then the owner runs steps 4 to 9 on their own computer, and pastes the output of step 9, which holds no secrets.

If the import refuses the `@workradar.test` addresses, change the email column in the workbook to a domain the owner controls, and the same ending in `scripts/check-setup.mjs`. No email is ever sent.

## 5. Who can do what
The database enforces this. The interface should match it, not replace it.

| | Manager | Team member |
|---|---|---|
| See tasks | Everything the team owns, and work with no owner | Work they own, work waiting on them, work they are waiting for |
| Add a task | For anyone on the team, or with no owner | For themselves |
| Start, finish, snooze, re-plan | Any team task | Their own |
| Change owner, customer impact or decision needed | Yes | No |
| Read AI summaries | The team, and each person | Their own, identical to the manager’s |

## 6. Data
Full definitions are in the migration file. The parts the screens need:

| Table | Use | Main columns |
|---|---|---|
| `people` | Names and access. Find yourself by `auth_id` | `id`, `name`, `job`, `access` (`manager`, `member`), `manager_id` |
| `tasks` | All work | `title`, `summary`, `owner_id`, `source`, `status` (`todo`, `in_progress`, `done`, `snoozed`), `due_at`, `planned_for`, `hours`, `impact`, `waiting_on`, `blocked_since`, `decision_needed`, `snoozed_until`, `done_at` |
| `task_waiting` | Who cannot move until a task is finished | `task_id`, `person_id` |
| `messages` | What each tool said | `source`, `sender`, `sent_at`, `body`, `task_id` |
| `events` | What happened today. The database writes these when work changes | `happened_at`, `body`, `task_id`, `kind` |
| `settings` | The demo clock, 4:10 PM on the import day | `demo_now`, `timezone` |

- **Time:** always use `settings.demo_now` and `settings.timezone`. Never the browser’s clock.
- **Ranking:** use `rank()` from `supabase/functions/_shared/priority.js`. Give each task a `waiting` list of person ids first. `viewer` is the manager’s id.
- **Adding a task:** send `title`, `owner_id`, `created_by` (your own id), `due_at`, `planned_for`, `hours`. The database sets the id and source.
- **Undo:** write the old values back. The change stays in the timeline.
- **Snooze:** set `status` to `snoozed` and `snoozed_until` to a real time. Snoozed work whose time has passed on the demo clock counts as open.

## 7. Files to add
| File | Job |
|---|---|
| `src/lib/supabase.js` | The one Supabase client |
| `src/lib/session.jsx` | Who is signed in, their `people` row, sign-in, sign-out |
| `src/lib/work.js` | Load tasks with waiting lists, messages and events; save changes; undo |
| `src/lib/summary.js` | Call the summary function; return its answer or a clear error |
| `src/components/SignIn.jsx`, `MyWork.jsx`, `Planner.jsx`, `Team.jsx`, `Person.jsx`, `Connections.jsx`, `AddTask.jsx`, `Summary.jsx` | One for each new screen or shared part |

`Summary.jsx` and the task rows are shared by My work and the person page, so both people see the same thing. Styles for all of these are already in `src/styles.css`: `.sum`, `.todo`, `.week`, `.team`, `.conn`, `.split`. Add phone rules for them.

## 8. Screens
Addresses stay as they are now, after the `#`. No server rules are needed for hosting.

| Screen | Address | Who | Design |
|---|---|---|---|
| Sign in | shown when signed out | Everyone | 01 |
| Today | `#today` | Manager home | 02 |
| Priority feed | `#feed` | Manager | 03 |
| Team | `#team` | Manager | 04 |
| Person | `#person-rohan` | Manager | 05 |
| Item details | `#wr-101` | Everyone, for work they can see | 06 |
| Search | `#search` | Everyone | 07 |
| My work | `#work` | Member home | 08 |
| Planner | `#planner` | Member | 09 |
| Connections | `#connections`, linked in the footer | Everyone | 10 |
| Empty and error | on any screen | Everyone | 11, 12, 13 |

A member who opens a manager address goes to My work. A manager who opens `#work` or `#planner` goes to Today.

**Sign in.** Email and password. When `VITE_DEMO_PASSWORD` is set, show “As Ananya, manager” and “As Rohan, team member”. Wrong details show “That email or password is not right.” Every other screen has a “Sign out” choice under the person’s name.

**My work.** In this order: AI summary, waiting on you, you are waiting for, today, later, done today. Hide a waiting section when it is empty. The check button finishes a task and offers Undo.

**Add a task.** Title and due date are required. Planned day and hours are optional. A manager also chooses an owner.

**Planner.** Five days from the demo day, plus “Not planned” when something is. Each day shows its total hours, and says “Over 8 hours” when it is. “Plan for” opens a menu of days. Dragging is optional, and never the only way.

**Team.** One row for each person: working on, waiting for, open hours, next due. Blocked people first, then by name. Never sort or score people by output.

**Person.** The same layout as My work, without check buttons, plus “Give Rohan a task”.

**Item details.** As now. Members see actions only on their own tasks, and do not see the score panel.

**Priority feed.** Show the first three in “Can wait”, then “Show 20 more”.

**Connections.** Count messages for each source. Label every tool “Sample data”. No “Connect” button.

**Look.** Figtree, white ground. Red only for “act now”, yellow only for waiting, blue for links and main buttons.

## 9. AI summaries
```js
const { data, error } = await supabase.functions.invoke('summary', { body: { person_id } }) // null for the team
// data: { by: 'ai' | 'rules', headline, sentences, saved?, reason?: 'off' | 'budget' | 'failed' }
```
- Show links with `parseLinks` from `src/lib/briefing.js`.
- Say who wrote it: “Written by Claude”, or “Written by the ranking rules” with the reason in plain words.
- On My work add “Ananya sees this same summary”. On the person page add “Rohan sees this same summary”.
- Call it when the page opens and when Refresh is pressed. After an action, show “Work has changed since this was written” instead of calling again.
- Never hold up the page for it. Show the rest first.

**Cost.** Haiku 5.5 is $0.10 per million input tokens and $0.50 per million output tokens (checked 26 December 2026). The largest call costs roughly a tenth of a cent. Saved summaries are reused until the work changes. The function stops calling Claude once `AI_BUDGET_USD` is spent.

The older “Draft a message with AI” feature uses the local proxy. Hide it in the deployed app. Do not spend time moving it.

## 10. Build order
Run `npm test` and `npm run build`, then commit, after each step.

| Step | Build | Done when |
|---|---|---|
| 1 | Setup, section 4 | `npm run check` says everything is connected |
| 2 | Supabase client, sign-in, sign-out, routes by access | Ananya lands on Today, Rohan on My work. Rohan opening `#team` is sent to My work |
| 3 | Move the existing screens to the database | Ananya’s top three are WR-101 (77), WR-102 (70), WR-103 (61). The feed shows 29 open |
| 4 | My work, Add a task | Rohan has 5 open tasks. One he adds shows on his person page for Ananya after a refresh |
| 5 | Planner | Moving a task changes its day for both people |
| 6 | Team and person pages | Seven people, with Dev, Kabir, Priya, Rohan and Sana first |
| 7 | AI summaries on Today, My work and the person page | The same words for Rohan and Ananya. With the Claude secret removed, new summaries come from the rules and say so |
| 8 | Connections, empty and error states, phone layout | No sideways scrolling at 390 pixels. Every action works from the keyboard |
| 9 | Remove the old mock data | `src/data/seed.js`, `src/lib/priority.js`, `src/lib/store.js` and `src/lib/format.js` are gone. Their tests now cover the new code. `design/build.mjs` needs those files, so remove it too |
| 10 | Deploy | See below |

**Deploy.** The owner chose GitHub Pages instead of Vercel, and to do it early so each step can be opened. **Owner:** on GitHub, under Settings, Pages, set Source to “GitHub Actions”. From then on `.github/workflows/pages.yml` puts `main` online after each change, using the values already saved as GitHub secrets.

## 11. Final check
Do this in the deployed app, in a private window.

1. Open the demo as Rohan. Add a task called “Prepare demo”, planned for today.
2. Finish “Review the payment retry change”.
3. Sign out, and open the demo as Ananya. Open Team, then Rohan.
4. “Prepare demo” is listed. Priya is no longer waiting on Rohan. The timeline on Today says Rohan finished the review.
5. Press Refresh on Rohan’s summary. It is written by Claude and no longer says the review is waiting.
6. Assign “Invoice PDFs show the wrong tax for three accounts” to Priya, then undo it.
7. Run “Reset the demo” on GitHub, or `npm run import` and then `npm run check`.

## 12. Rules
- Never put the Supabase secret key or the Claude key in `src/`, in a `VITE_` setting, in a commit, or on screen.
- Never loosen an access rule to make a screen work. Change rules only in a new migration, with a test.
- Show message text and AI answers as text, never as HTML.
- Describe the work, never judge the worker.
- Keep plain JavaScript and React. Ask before adding a dependency.
- In `docs/PROMPTS.md`, record important prompts and every change the owner makes by hand. The assignment asks for both.

## 13. Not in this version
Live Slack, Jira, GitHub or email connections, sending messages, several teams, performance scores, sign-up, password reset.

## First message for Claude Code
> Read CLAUDE.md and docs/02-SPEC.md in full, then look at the screens in docs/design. Start with step 1 of the build order. Tell me exactly which setup steps need me, one at a time, and never ask me to paste a key into this chat. After each step, run the tests and the build, commit, and tell me what I can look at. Stop and ask if something in the spec does not work on real Supabase.
