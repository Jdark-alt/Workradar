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
