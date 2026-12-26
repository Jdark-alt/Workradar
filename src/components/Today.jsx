import { useState } from 'react';
import { useSummary } from '../lib/summary.js';
import { reasons } from '../lib/work.js';
import { Chain, Who, link } from './Bits.jsx';
import { Byline, Sentences } from './Summary.jsx';

function Briefing({ data }) {
  const summary = useSummary(null, data), { answer, busy } = summary;
  return (
    <div className="brief" aria-live="polite" aria-busy={busy}>
      <p className="meta">Briefing at {data.time.clock(data.time.now)}</p>
      <h1 className="h1">{answer ? answer.headline : 'Writing your briefing'}</h1>
      {answer ? <Sentences list={answer.sentences} data={data} /> : <p className="para">This takes a few seconds. Everything else on this page is ready now.</p>}
      <Byline summary={summary} from={` from ${data.open.length} open items`} button="Refresh briefing" />
    </div>
  );
}

export default function Today({ data }) {
  const [allDay, setAllDay] = useState(false);
  const { open, blocked, events, time } = data;
  const now = open.filter((t) => t.band === 'now');
  const shown = allDay ? events : events.slice(-6);
  return (
    <main>
      <section className="hero">
        <Briefing data={data} />
        <div className="alarm">
          <h2 className="h2">Needs attention now</h2>
          {now.map((t) => (
            <a className="alarm-row" key={t.id} href={link(t.id)}><span className="alarm-t">{t.title}</span><span className="alarm-s">{t.decision_needed ? `${t.decision_needed}. ` : ''}{time.due(t.due_at)}.</span></a>
          ))}
          {!now.length && <p className="none">Nothing urgent right now.</p>}
        </div>
      </section>
      <section className="mid">
        <div className="col">
          <div className="head"><h2 className="h2">Top work today</h2><a className="link" href="#feed">See all {open.length}</a></div>
          {open.slice(0, 5).map((t, n) => (
            <a className="trow" key={t.id} href={link(t.id)}><span className="num">{n + 1}</span><span><span className="t">{t.title}</span><span className="s">{reasons(t).slice(0, 2).join(' · ')}</span></span><Who id={t.owner_id} data={data} /></a>
          ))}
          {!open.length && <p className="none">No open work. Snoozed and finished work is in the priority feed.</p>}
        </div>
        <div className="col-b">
          <h2 className="h2">Who is blocked</h2>
          {blocked.map((t) => <Chain key={t.id} task={t} data={data} />)}
          {!blocked.length && <p className="none">Nobody is blocked.</p>}
        </div>
      </section>
      <section className="day">
        <div className="head"><h2 className="h2">What happened today</h2>{events.length > 6 && <button type="button" className="plain" onClick={() => setAllDay(!allDay)}>{allDay ? 'Show the latest six' : `Show all ${events.length}`}</button>}</div>
        <div className="stops" style={{ rowGap: 24 }}>
          {shown.map((e) => (
            <a className="stop" key={e.id} href={e.task_id ? link(e.task_id) : '#today'}><span className="bar"><span className={`dot${e.kind === 'info' ? '' : ` dot-${e.kind}`}`} /></span><span><span className="time">{time.clock(e.happened_at)}</span><span className="stop-t">{e.body}</span></span></a>
          ))}
        </div>
      </section>
    </main>
  );
}
