import { useState } from 'react';
import { people, ME } from '../data/seed.js';
import { askAI } from '../lib/ai.js';
import { draftPrompt, draftTo, rulesDraft } from '../lib/briefing.js';
import { dueText, when, clock, waited, first } from '../lib/format.js';
import { Actions } from './Bits.jsx';

function Draft({ item, aiOff }) {
  const [state, set] = useState({ text: '', by: null });
  const [copied, setCopied] = useState(false);
  const to = draftTo(item);
  if (!to) return null;
  const write = async () => {
    setCopied(false); set({ text: '', by: 'loading' });
    try {
      if (aiOff) throw new Error('unavailable');
      const text = (await askAI(draftPrompt(item))).trim();
      if (!text) throw new Error('failed');
      set({ text, by: 'ai' });
    } catch { set({ text: rulesDraft(item), by: 'rules' }); }
  };
  const copy = async () => { try { await navigator.clipboard.writeText(state.text); setCopied(true); } catch { document.getElementById('draft').select(); } };
  return (
    <section>
      <h2 className="h3">Message to {first(people[to].name)}</h2>
      {state.by === null && <button type="button" className="btn" onClick={write}>Draft a message with AI</button>}
      {state.by === 'loading' && <p className="meta thinking">Claude is writing a draft.</p>}
      {(state.by === 'ai' || state.by === 'rules') && <>
        <p className="meta">{state.by === 'ai' ? 'Drafted by Claude. Check it before you send it.' : 'Live AI is not connected, so this is a standard template.'} WorkRadar never sends messages for you.</p>
        <textarea id="draft" className="draft" aria-label="Message draft" value={state.text} onChange={(e) => { setCopied(false); set({ ...state, text: e.target.value }); }} />
        <div className="acts" style={{ marginTop: 8 }}><button type="button" className="btn btn-main" onClick={copy}>{copied ? 'Copied' : 'Copy message'}</button><button type="button" className="btn" onClick={write}>Write again</button></div>
      </>}
    </section>
  );
}

export default function Detail({ item, data, act, aiOff }) {
  const place = data.open.findIndex((i) => i.id === item.id) + 1;
  const status = item.status === 'done' ? `Done at ${clock(item.doneAt)}` : item.status === 'snoozed' ? `Snoozed until ${item.snoozedUntil}` : dueText(item.due);
  return (
    <main className="main">
      <a className="link" href="#feed">Back to priority feed</a>
      <div className="detail">
        <div>
          <h1 className="title">{item.title}</h1>
          <p className="meta">{item.id} · {item.owner ? `Owned by ${item.owner === ME ? 'you' : people[item.owner].name}` : 'No owner'} · {status}</p>
          <p className="lead">{item.summary}</p>
          {item.ask && item.status === 'open' && (item.owner === null || item.waitingOn === ME) && <div className="ask">Waiting on you: {item.ask[0].toLowerCase() + item.ask.slice(1)}</div>}
          {item.blocks.length > 0 && item.status !== 'done' && <p>{item.blocks.map((b) => people[b].name).join(' and ')} {item.blocks.length > 1 ? 'have' : 'has'} been blocked for {waited(item.blockedSince)}.</p>}
          <div style={{ marginTop: 16 }}><Actions item={item} load={data.load} act={act} long /></div>
          <h2 className="h3">What each tool says</h2>
          {item.signals.map((s, n) => <div className="sig" key={n}><span className="src">{s.source}</span><div><span className="s">{s.who}, {when(s.time)}</span><p className="quote">{s.text}</p></div></div>)}
          {item.status !== 'done' && <Draft key={item.id + item.owner} item={item} aiOff={aiOff} />}
        </div>
        <aside className="side">
          <h2 className="h2">{place === 1 ? 'Why it is first' : place ? `Why it is number ${place}` : 'How it was scored'}</h2>
          <div className="big">{item.score}</div><p className="meta">out of 100 points</p>
          {item.factors.map((f) => <div className="fac" key={f.label}><div className="fac-h"><span>{f.label}</span><span>{f.points} of {f.max}</span></div><div className="meter"><div className="fill" style={{ width: `${(f.points / f.max) * 100}%` }} /></div><span className="s">{f.text}</span></div>)}
          <p className="s" style={{ marginTop: 18 }}>Fixed rules set this score. AI does not change it.</p>
        </aside>
      </div>
    </main>
  );
}
