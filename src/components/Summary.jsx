// The AI summary, on My work and the person page. Today uses the same parts for its briefing.
import { parseLinks } from '../lib/briefing.js';
import { useSummary, writtenBy } from '../lib/summary.js';
import { first } from '../lib/words.js';
import { link } from './Bits.jsx';

// Always shown as text and links, never as HTML.
export function Sentences({ list, data }) {
  const ids = new Set(data.all.map((t) => t.id));
  return (
    <p className="para">{list.map((s, n) => (
      <span key={n}>{parseLinks(s, ids).map((p, k) => (p.id ? <a key={k} className="ref" href={link(p.id)}>{p.text}</a> : p.text))} </span>
    ))}</p>
  );
}

export function Byline({ summary: { answer, busy, stale, problem, refresh }, from, note, button }) {
  return (
    <div className="byline">
      {answer && <span>{writtenBy(answer, from)}.{note && ` ${note}`}</span>}
      {stale && <span className="stale">Work has changed since this was written.</span>}
      {problem && <span className="stale">We could not refresh this. Try again in a moment.</span>}
      {refresh && answer && <button type="button" className="btn" aria-disabled={busy} onClick={() => { if (!busy) refresh(); }}>{busy ? 'Refreshing' : button}</button>}
    </div>
  );
}

export default function Summary({ person, data }) {
  const summary = useSummary(person.id, data);
  const { me, people, time } = data;
  const other = person.id === me.id ? people.find((p) => p.id === me.manager_id) : person;
  return (
    <section className={`sum${summary.answer ? '' : ' writing'}`} aria-label="Summary" aria-live="polite" aria-busy={summary.busy}>
      <p className="meta">Summary at {time.clock(time.now)}</p>
      <h2 className="sum-h">{summary.answer ? summary.answer.headline : 'Writing the summary'}</h2>
      {summary.answer ? <Sentences list={summary.answer.sentences} data={data} /> : <p className="para">This takes a few seconds. The work below is ready now.</p>}
      <Byline summary={summary} note={other && other.id !== me.id && `${first(other.name)} sees this same summary.`} button="Refresh" />
    </section>
  );
}
