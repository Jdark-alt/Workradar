import { useState } from 'react';
import { people } from '../data/seed.js';
import { search } from '../lib/store.js';
import { dueText } from '../lib/format.js';
import { Lens, link } from './Bits.jsx';

function Hit({ text, query }) {
  const terms = query.split(/\s+/).filter(Boolean).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!terms.length) return text;
  return text.split(new RegExp(`(${terms.join('|')})`, 'gi')).map((p, n) => (n % 2 ? <mark className="mark" key={n}>{p}</mark> : p));
}

export default function Search({ data, query, setQuery }) {
  const [source, setSource] = useState(null);
  const q = query.trim();
  const found = search(data.all, q, source);
  return (
    <main className="main">
      <h1 className="title">Search</h1>
      <label className="box" style={{ marginTop: 18 }}><Lens /><input className="find-in" autoFocus type="search" aria-label="Search work, people and messages" placeholder="Search work, people and messages" value={query} onChange={(e) => setQuery(e.target.value)} onFocus={(e) => { const n = e.target.value.length; e.target.setSelectionRange(n, n); }} /></label>
      <div className="chips" role="group" aria-label="Filter by tool">
        {[null, 'Slack', 'Jira', 'GitHub', 'Email'].map((s) => <button type="button" key={s ?? 'all'} aria-pressed={source === s} className={`chip${source === s ? ' chip-on' : ''}`} onClick={() => setSource(s)}>{s ?? 'Everything'}</button>)}
      </div>
      {!q && <div><p className="meta">Try a customer, a teammate or a word from a message.</p><div className="chips">{['Brightcart', 'Priya', 'release', 'approval'].map((t) => <button type="button" className="chip" key={t} onClick={() => setQuery(t)}>{t}</button>)}</div></div>}
      {q && found.length > 0 && <p className="meta" role="status">{found.length} item{found.length > 1 ? 's mention' : ' mentions'} “{q}”{source ? ` in ${source}` : ''}</p>}
      {found.map(({ item: i, signal: s }) => (
        <a className="res" key={i.id} href={link(i.id)}>
          <span className="t"><Hit text={i.title} query={q} /></span>
          <span className="s">{i.status === 'done' ? 'Done' : i.status === 'snoozed' ? 'Snoozed' : `Score ${i.score}`} · <Hit text={i.owner ? people[i.owner].name : 'No owner'} query={q} /> · {dueText(i.due)}</span>
          <p className="quote" style={{ marginTop: 8 }}>{s ? <><b>{s.source}:</b> <Hit text={s.who} query={q} />, “<Hit text={s.text} query={q} />”</> : <Hit text={i.summary} query={q} />}</p>
        </a>
      ))}
      {q && !found.length && (
        <section className="fail" style={{ background: 'var(--wash)' }} role="status">
          <h2 className="h1" style={{ margin: 0 }}>No match for “{q}”</h2>
          <p className="para">{source ? `Nothing in ${source} mentions it. Try all tools.` : 'Check the spelling, or try a teammate’s name or a word from the message.'}</p>
          <div className="acts">{source && <button type="button" className="btn btn-main" onClick={() => setSource(null)}>Search everything</button>}<button type="button" className="btn" onClick={() => setQuery('')}>Clear search</button></div>
        </section>
      )}
    </main>
  );
}
