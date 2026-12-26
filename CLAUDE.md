# WorkRadar

Start with `docs/02-SPEC.md`. It says what exists, what to build, and in what order. Screens to match are in `docs/design/`, and as editable layers in [Figma](https://www.figma.com/design/sAVuHnRLts1mcftPKV8VJU).

- Work through the build order one step at a time. Run `npm test` and `npm run build`, then commit, before the next step.
- Keep plain JavaScript, React and `src/styles.css`. Ask before adding a dependency.
- Access rules live in `supabase/migrations/`. Change them only with a new migration and a test in `tests/backend.test.js`.
- The ranking is in `supabase/functions/_shared/priority.js`. AI never changes the order.
- `npm run check` tests sign-in, access, data and AI together. Run it after any backend change.
- Never print, read aloud or commit `.env`. Never put a secret key in `src/` or a `VITE_` variable.
- Words on screen: short, plain, sentence case. Describe the work, never judge the worker.
- Note important prompts and hand-made changes in `docs/PROMPTS.md`. The assignment asks for both.
