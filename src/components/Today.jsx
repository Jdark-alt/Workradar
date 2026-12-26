import { useState } from 'react';
import { people, ME, NOW } from '../data/seed.js';
import { reasons } from '../lib/priority.js';
import { parseLinks } from '../lib/briefing.js';
import { clock, dueText, waited, first } from '../lib/format.js';
import { Who, link } from './Bits.jsx';

function Briefing({ brief, open }) {
  const ids = new Set(brief.ids);
  const by = {
    loading: 'Claude is writing your briefing. This version comes from the ranking rules.',
    ai: `Written by Claude from ${brief.count} open items`,
    rules: 'Written by the ranking rules. Live AI is not connected here.',
    failed: 'Claude did not give a usable answer, so this version comes from the ranking rules.',
  }[brief.by];
  return (
    <div className="brief" aria-live="polite">
      <p className="meta">Briefing at {clock(NOW)}</p>
      <h1 className="h1">{brief.headline}</h1>
      <p className="para">{brief.sentences.map((s, n) => (
        <span key={n}>{parseLinks(s, ids).map((p, k) => (p.id ? <a key={k} className="ref" href={link(p.id)}>{p.text}</a> : p.text))} </span>
      ))}</p>
      <div className="byline">
        <span className={brief.by === 'loading' ? 'thinking' : ''}>{brief.stale ? 'You have acted on something since this was written.' : by}</span>
        {open.length > 0 && brief.by !== 'loading' && <button type="button" className="btn" onClick={brief.refresh}>{brief.by === 'ai' ? 'Refresh briefing' : 'Write with AI'}</button>}
      </div>
    </div>
  );
}

export default function Today({ data, brief }) {
  const [allDay, setAllDay] = useState(false);
  const { open, blocked, events } = data;
  const now = open.filter((i) => i.band === 'now');
  const shown = allDay ? events : events.slice(-6);
  return (
    <main>
      <section className="hero">
        <Briefing brief={brief} open={open} />
        <div className="alarm">
          <h2 className="h2">Needs attention now</h2>
          {now.map((i) => (
            <a className="alarm-row" key={i.id} href={link(i.id)}><span className="alarm-t">{i.title}</span><span className="alarm-s">{i.ask ? `${i.ask}. ` : ''}{dueText(i.due)}.</span></a>
          ))}
          {!now.length && <p className="none">Nothing urgent right now.</p>}
        </div>
      </section>
      <section className="mid">
        <div className="col">
          <div className="head"><h2 className="h2">Top work today</h2><a className="link" href="#feed">See all {open.length}</a></div>
          {open.slice(0, 5).map((i, n) => (
            <a className="trow" key={i.id} href={link(i.id)}><span className="num">{n + 1}</span><span><span className="t">{i.title}</span><span className="s">{reasons(i).slice(0, 2).join(' · ')}</span></span><Who id={i.owner} /></a>
          ))}
          {!open.length && <p className="none">No open work. Snoozed and finished work is in the priority feed.</p>}
        </div>
        <div className="col-b">
          <h2 className="h2">Who is blocked</h2>
          {blocked.map((i) => (
            <a className="chain" key={i.id} href={link(i.id)}>
              <span className="rail"><span>{i.blocks.map((b) => first(people[b].name)).join(', ')}</span><span className="track" /><span className="wait">waiting {waited(i.blockedSince)} for</span><span className="track" /><span>{i.waitingOn === ME ? 'You' : first(people[i.waitingOn].name)}</span></span>
              <span className="s">{i.title}{i.status === 'snoozed' ? ' (snoozed)' : ''}</span>
            </a>
          ))}
          {!blocked.length && <p className="none">Nobody is blocked.</p>}
        </div>
      </section>
      <section className="day">
        <div className="head"><h2 className="h2">What happened today</h2>{events.length > 6 && <button type="button" className="plain" onClick={() => setAllDay(!allDay)}>{allDay ? 'Show the latest six' : `Show all ${events.length}`}</button>}</div>
        <div className="stops" style={{ rowGap: 24 }}>
          {shown.map((e, n) => (
            <a className="stop" key={n} href={link(e.item)}><span className="bar"><span className={`dot${e.kind === 'info' ? '' : ` dot-${e.kind}`}`} /></span><span><span className="time">{clock(e.time)}</span><span className="stop-t">{e.text}</span></span></a>
          ))}
        </div>
      </section>
    </main>
  );
}
