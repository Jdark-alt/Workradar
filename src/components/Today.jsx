import { useMemo, useState } from 'react';
import { fallback } from '../../supabase/functions/_shared/summary.js';
import { parseLinks } from '../lib/briefing.js';
import { reasons } from '../lib/work.js';
import { lower } from '../lib/words.js';
import { Who, link } from './Bits.jsx';

function Briefing({ data }) {
  const { open, done, people, me, time, timeZone } = data;
  const brief = useMemo(() => fallback({ tasks: [...open, ...done], people, person: null, manager: me, now: time.now, timeZone }), [open, done, people, me, time, timeZone]);
  const ids = new Set(data.all.map((t) => t.id));
  return (
    <div className="brief" aria-live="polite">
      <p className="meta">Briefing at {time.clock(time.now)}</p>
      <h1 className="h1">{brief.headline}</h1>
      <p className="para">{brief.sentences.map((s, n) => (
        <span key={n}>{parseLinks(s, ids).map((p, k) => (p.id ? <a key={k} className="ref" href={link(p.id)}>{p.text}</a> : p.text))} </span>
      ))}</p>
      <div className="byline"><span>Written by the ranking rules</span></div>
    </div>
  );
}

export default function Today({ data }) {
  const [allDay, setAllDay] = useState(false);
  const { open, blocked, events, time, call } = data;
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
          {blocked.map((t) => (
            <a className="chain" key={t.id} href={link(t.id)}>
              <span className="rail"><span>{t.waiting.map(call).join(', ')}</span><span className="track" /><span className="wait">{t.blocked_since ? `waiting ${time.waited(t.blocked_since)} for` : 'waiting for'}</span><span className="track" /><span>{call(t.waiting_on ?? t.owner_id)}</span></span>
              <span className="s">{t.title}{t.status === 'snoozed' ? ` (${lower(time.until(t.snoozed_until))})` : ''}</span>
            </a>
          ))}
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
