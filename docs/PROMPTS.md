# Prompts

## 1. The request that started the project (from the student, spoken)
> In my Google Drive, there is a file called Work Radar AI powered work prioritization dashboard assignment. It's a new assignment that I have to do. [...] I want you to go through it, completely understand it, and then prepare a spec. Now, there are steps to these assignments, and I'll have to demonstrate that I have fulfilled these steps in a PDF as well as in a video that I will record of talking and explaining my thought process. So, as I pour down the steps, I want you to make a plan so that we build the project, but we have demonstrable proof of each step. [...] I want you to have separate files ready on each step for these things.

## 2. Prompts inside the app
Both are in `src/lib/briefing.js`: `briefingPrompt` (the dashboard summary) and `draftPrompt` (the message draft).

## 3. The change to version 2 (from the student, spoken)
> We can have team members enter their task, get a to-do list from their side, from various sources, and then the manager can get a summary of who is doing what. [...] this app should have multiple logins, or rather people should have different access, right? One can be the manager and one can be the team member. [...] So if we use Haiku just to summarize the task that each person is doing, we can just connect the API to the backend.

This changed the product: team members became users, and the PRD, spec and data were rewritten. The summary prompt is in `supabase/functions/_shared/summary.js`.

## 4. Your own follow-up prompts
Add any prompt you use to change the project from here on, with what it changed.

### Step 1: setup
> Read CLAUDE.md and docs/02-SPEC.md in full, then look at the screens in docs/design. Start with step 1 of the build order. Tell me exactly which setup steps need me, one at a time, and never ask me to paste a key into this chat. After each step, run the tests and the build, commit, and tell me what I can look at. Stop and ask if something in the spec does not work on real Supabase.

What it changed: the database, import, access rules and summary function were first run on a local copy of Supabase, with a stand-in for Claude. None of them needed a fix. Two files were added or changed: `.github/workflows/test.yml` runs the tests and the build on every push, and `.gitignore` now skips the folder the Supabase command line creates.

> Can we do this without the terminal?

> Build the GitHub button

What they changed: `.github/workflows/supabase.yml` sets up Supabase or resets the demo from the GitHub website, and `scripts/check-secrets.mjs` checks the saved values first. The owner agreed to keep the keys as GitHub secrets for this. The spec's `npx supabase db push` was also corrected to `npx supabase db push --remote`, because the current command line changes a local database without it.

First run on the real project: everything connected. Two wording problems were fixed. A person's summary said “needs your approval”, which is wrong for one of its two readers, so the prompt now asks for names. Undoing an assignment was logged as “gave nobody”, and is now “removed the owner from” (`0002_timeline_wording.sql`).

> Lets do it via github pages only? unless the brief explicitly said to use vercel?

What it changed: the assignment does not name a host, so the app goes on GitHub Pages (`.github/workflows/pages.yml`) and Vercel is out of the spec. It happens before step 3 instead of in step 10.

> Merge every step

What it changed: each finished step is merged into `main` and goes live once its tests and build pass.

### Step 3: the manager's screens read the database
No new prompt. Today, the priority feed, item details and search now use `src/lib/work.js`. Two choices worth knowing:
- **Undo sometimes writes twice.** The database moves a wait along with a new owner and stamps the finish time itself, so writing the old values back once was not always enough. Tests run the app's own undo against the real rules.
- **“Reset sample data” left the footer.** The data is shared now, so resetting it is a button on GitHub that only the owner can press.

Until step 7 the briefing on Today comes from the ranking rules, and says so.

### Step 4: My work and Add a task
> Start step 4

What it changed: team members have a My work page with check buttons, and can add tasks. The person page (`#person-rohan`) was built here instead of in step 6, because this step is proved by Ananya seeing Rohan's new task on it. Both pages use one shared list, `WorkList.jsx`, and a test checks that the list is the same for the manager and for each person.

Choices the spec left open:
- “Today” is what was planned for today or before, plus anything due by the end of today.
- Snoozed work stays in “Later” with its return time, so nobody loses sight of it.
- A new task is due at 5:00 PM unless the person changes the time.
- “Start” and “Pause” are on the item page, for a person's own tasks.

### Step 5: Planner
> Start step 5

What it changed: `Planner.jsx`, with a “Plan for” menu on each task. There is no dragging, which the spec made optional.

Choices the spec left open:
- Work planned for a day that has passed shows under Today, and says which day it was planned for.
- Work planned for after the fifth day has its own section, so it does not vanish.
- The planned day is also on the item page, so a manager can see it.

### Step 6: Team page
> Start step 6

What it changed: `Team.jsx`. The person page it leads to was built in step 4. Tests check that people are ordered only by whether they are blocked and by name, whatever work they finish or take on.

Two small additions to the design: “and 1 more” when someone waits on more than one task, and “Not started” when nothing of theirs is in progress.

### Step 7: AI summaries
> Start step 7

What it changed: `src/lib/summary.js` and `Summary.jsx` show the summaries on Today, My work and the person page. One earlier request to Claude had failed for a reason we could not see, so the function in `supabase/functions/_shared/summary.js` is now sturdier: it asks for a fixed answer format, leaves more room for thinking, writes the reason to the log, and tries once more. “Update the summary function” is a new choice on the setup button.

Testing on the live site then showed the same failure twice more, and that two people opening a page at the same moment could get different words. The first summary saved now wins.

Changes to the prompt Claude gets, after reading nine real summaries:
- Use first names, and leave the person's name out of the headline, which already sits under it.
- A link replaces the task's name. Some sentences had named the same task twice.
- Say who is waiting for what, never that someone “has not delivered”. One summary had said that.
- Snoozed work is kept apart, so a briefing does not start with it.

Choices the spec left open:
- “Work has changed since this was written” appears only when a fact in that summary changed, and goes away after Undo.
- If a refresh fails, the summary already on screen stays there.
- “Everything done” in the demo view never calls Claude, because its data is not real.
