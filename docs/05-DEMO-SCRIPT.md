# Demo script, about 6 minutes

Say it in your own words. The lines are a guide, and the timings add up to 6 minutes.

**Before you record:** open the live app, click **Reset sample data**, and let the briefing finish. Keep the PRD, the design canvas and the AI workflow PDF open in other tabs.

## 1. Problem understanding (0:00 to 0:50)
**Show:** the PRD, page 1.

> An engineering manager's day is spread across Slack, Jira, GitHub and email. Asana's 2022 research found managers spend 62% of their day coordinating work. The information is all there. Nobody has put it in order. So someone on the team can be stuck for a full day, waiting on an approval the manager never noticed.
>
> WorkRadar answers four questions on one screen: what is my top work, what happened today, what needs me right now, and who is blocked.

## 2. Product decisions (0:50 to 1:50)
**Show:** the design canvas, then the feature table in the PRD.

> I made three decisions early.
>
> First, one item per piece of work, not one per notification. If a problem shows up as an email, a ticket and a pull request, that is one item.
>
> Second, rules rank and AI explains. The order comes from a 100-point formula you can open and check. The AI writes the summary. It cannot change the order.
>
> Third, I rank by the cost of the manager not acting. A blocked teammate counts, not just a priority label.
>
> I left live integrations out on purpose. If the ranking isn't useful with sample data, connecting real tools won't fix it.

## 3. Live application (1:50 to 4:20)
**Show:** the live app.

| Do this | Say this |
|---|---|
| Stay on **Today** | It's 4:10 PM. The briefing tells Ananya where to start, and each link opens the work it mentions. |
| Point at the red panel, then **Who is blocked** | Three things need her now. Here I can see who is waiting, for how long, and for whom. Four people are waiting on her. |
| Click **Payment webhooks are failing for Brightcart** | 77 out of 100, and here is every point. Below, the email, the ticket, the pull request and the chat, in order. |
| Click **Draft a message with AI** | It writes a draft for Rohan. It won't claim she approved anything, and it never sends. |
| Click **Mark done** | She has approved the rollback, so I mark it done. |
| Go to **Priority feed**, find **Invoice PDFs**, click **Assign**, choose **Priya** | This one had no owner and is due tonight. The menu shows how busy each person is. |
| On **Final design for the refund flow**, click **Snooze** | It warns me that Kabir stays blocked. Snoozing hides work from me, but it doesn't help him. Choose **Tomorrow morning**. |
| Click **Undo** | Every action can be undone. |
| Return to **Today** | Sana is no longer blocked, the day's timeline shows what I did, and the briefing knows it's out of date. |
| Search for `brightcart` | It searches inside messages as well as titles. |
| In **Demo view**, choose **Everything done** and open the feed, then **Nothing loads** | The empty and error states tell you what to do next. |

## 4. AI workflow (4:20 to 5:20)
**Show:** the AI workflow PDF.

> I used Claude to build this, and Claude also runs inside it. I worked one step at a time: spec, PRD, design, code, tests. Each step fed the next.
>
> The prompt I'd point to is the briefing prompt. Every sentence has to link to a real item. The app checks that, and drops any sentence that doesn't. If nothing is left, it shows a written fallback and says so.
>
> The limit is that the check catches made-up items. It can't catch a wrong detail about a real one.
>
> **Add here:** one thing you changed by hand, and why.

## 5. Future improvements (5:20 to 6:00)
**Show:** the dashboard.

> Next, I'd put this in front of five managers and compare my ranking with theirs, because the weights are still my guess. Then I'd connect one real tool, starting with Jira. After that comes the hard part: working out that a Slack thread and a ticket are about the same thing.
>
> That's WorkRadar. Thank you.

## Questions a mentor may ask
- **Why not let AI do the ranking?** The same input must give the same order, and a manager has to be able to check it. You can test a formula. You can't test a mood.
- **Where do the weights come from?** They are my starting assumption. Deadline and customer impact weigh most because missing them is hardest to undo.
- **What is the biggest risk?** Getting permission to read a team's tools, then matching messages to the right work.
- **What happens without AI?** Everything works except the natural wording. The ranking never depended on it.
