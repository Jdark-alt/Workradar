import { useState } from 'react';
import { askAI } from '../lib/ai.js';
import { draftPrompt, draftTo, rulesDraft } from '../lib/briefing.js';
import { first, lower } from '../lib/words.js';
import { isOpen } from '../lib/work.js';
import { Actions, Done, canChange } from './Bits.jsx';

function Draft({ task, data }) {
  const [state, set] = useState({ text: '', by: null });
  const [copied, setCopied] = useState(false);
  const to = draftTo(task, data.me);
  if (!to) return null;
  const write = async () => {
    setCopied(false); set({ text: '', by: 'loading' });
    try {
      const text = (await askAI(draftPrompt(task, data))).trim();
      if (!text) throw new Error('failed');
      set({ text, by: 'ai' });
    } catch { set({ text: rulesDraft(task, data), by: 'rules' }); }
  };
  const copy = async () => { try { await navigator.clipboard.writeText(state.text); setCopied(true); } catch { document.getElementById('draft').select(); } };
  return (
    <section>
      <h2 className="h3">Message to {first(data.name(to))}</h2>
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

// “today” or “Wednesday”, in the middle of a sentence.
const plainDay = (time, date) => { const n = time.daysTo(date), name = time.dayName(n); return Math.abs(n) < 2 ? lower(name) : name; };

export default function Detail({ task, data, act }) {
  const { me, manager, time, name } = data;
  const place = data.open.findIndex((t) => t.id === task.id) + 1;
  const status = task.status === 'done' ? time.done(task.done_at) : task.status === 'snoozed' ? time.until(task.snoozed_until) : time.due(task.due_at);
  const doing = task.status === 'in_progress' ? 'In progress · ' : '';
  const planned = task.planned_for && isOpen(task) ? ` · Planned for ${plainDay(time, task.planned_for)}` : '';
  const ask = task.decision_needed && isOpen(task) && (task.waiting_on === me.id || (manager && !task.owner_id));
  const boxed = ask && canChange(task, data);
  return (
    <main className="main">
      <a className="link" href={manager ? '#feed' : '#work'}>{manager ? 'Back to priority feed' : 'Back to my work'}</a>
      <div className="detail">
        <div>
          <h1 className="title">{task.title}</h1>
          <p className="meta">{task.id} · {task.owner_id ? `Owned by ${task.owner_id === me.id ? 'you' : name(task.owner_id)}` : 'No owner'} · {doing}{status}{planned}</p>
          {task.summary && <p className="lead">{task.summary}</p>}
          {ask && <div className="ask"><span>Waiting on you: {lower(task.decision_needed)}</span>{boxed && <Done task={task} act={act} main />}</div>}
          {task.waiting.length > 0 && task.status !== 'done' && <p>{task.waiting.map(name).join(' and ')} {task.waiting.length > 1 ? 'have' : 'has'} been blocked{task.blocked_since && ` for ${time.waited(task.blocked_since)}`}.</p>}
          <div style={{ marginTop: 14 }}><Actions task={task} data={data} act={act} long boxed={boxed} /></div>
          <h2 className="h3">What each tool says</h2>
          {task.messages.map((m) => <div className="sig" key={m.id}><span className="src">{m.source}</span><div><span className="s">{m.sender}, {time.when(m.sent_at)}</span><p className="quote">{m.body}</p></div></div>)}
          {!task.messages.length && <p className="none">No messages mention this yet.</p>}
          {import.meta.env.DEV && manager && task.status !== 'done' && <Draft key={task.id + task.owner_id} task={task} data={data} />}
        </div>
        {manager && <aside className="side">
          <h2 className="h2">{place === 1 ? 'Why it is first' : place ? `Why it is number ${place}` : 'How it was scored'}</h2>
          <div className="big">{task.score}</div><p className="meta">out of 100 points</p>
          {task.factors.map((f) => <div className="fac" key={f.label}><div className="fac-h"><span>{f.label}</span><span>{f.points} of {f.max}</span></div><div className="meter"><div className="fill" style={{ width: `${(f.points / f.max) * 100}%` }} /></div><span className="s">{f.text}</span></div>)}
          <p className="s" style={{ marginTop: 18 }}>Fixed rules set this score. AI does not change it.</p>
        </aside>}
      </div>
    </main>
  );
}
