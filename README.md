# WorkRadar

One screen that tells an engineering manager what needs them today, why, and who is stuck. Built with mock data for a made-up team.

## Where this is going
The app here runs on mock data for one user. `docs/02-SPEC.md` describes the next version, with sign-in, a database and team member screens. Its backend is already in `supabase/`.

## Run it
You need Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

Open the address it prints. To see live AI locally, copy `.env.example` to `.env`, add an Anthropic API key, and restart. Without a key the briefing and message drafts use written rules, and the screen says so.

## Commands
| Command | What it does |
|---|---|
| `npm run dev` | Starts the app for development |
| `npm test` | Runs the automated tests |
| `npm run import` | Fills Supabase from the demo workbook. Resets the demo |
| `npm run check` | Checks sign-in, access, data and AI on your Supabase project |
| `npm run build` then `npm run preview` | Builds and serves the finished app |
| `npm run design` | Rebuilds the design screens from the shared styles |

To set up Supabase or reset the demo without a terminal, use “Set up Supabase” in the GitHub Actions tab. Section 4 of the spec explains it.

The app is hosted on GitHub Pages, which updates each time `main` changes. AI summaries come from the Supabase function, so the Claude key never reaches the browser. “Draft a message with AI” still needs the local proxy, so it does not work there.

## Where things are
| Folder | Contents |
|---|---|
| `src/lib/priority.js` | The 100-point ranking rules |
| `src/lib/briefing.js` | AI prompts, the check on AI answers, and the fallback text |
| `src/lib/store.js` | Assign, done, snooze, undo, search |
| `src/data/seed.js` | Mock data |
| `src/components/` | The four screens |
| `supabase/` | Database, access rules and the AI summary function |
| `data/` | Demo data workbook |
| `server/claude-proxy.js` | Keeps the API key out of the browser |
| `docs/` | Plan, spec, prompts, demo script and screenshots |

Font: Figtree, under the SIL Open Font License (`src/fonts/LICENSE.txt`).
