import { useState } from 'react';
import { BANDS, reasons } from '../lib/work.js';
import { Who, Actions, link } from './Bits.jsx';

const NOTE = { now: '60 points and above', today: '35 to 59 points', later: 'Below 35 points' };
const NONE = { 'Waiting on you': 'Nothing is waiting on you.', 'Blocking someone': 'No open work is blocking anyone.', 'No owner': 'Everything has an owner.', Snoozed: 'Nothing is snoozed.', Done: 'Nothing finished yet today.' };
const FEW = 3;

export default function Feed({ data, act }) {
  const [tab, setTab] = useState('All');
  const [more, setMore] = useState(false);
  const { open, snoozed, done, time } = data;
  const tabs = {
    All: open,
    'Waiting on you': open.filter((t) => t.waiting_on === data.me.id),
    'Blocking someone': open.filter((t) => t.waiting.length),
    'No owner': open.filter((t) => !t.owner_id),
    Snoozed: snoozed,
    Done: done,
  };
  const list = tabs[tab];
  const banded = tab !== 'Snoozed' && tab !== 'Done';
  const row = (t) => (
    <article className="frow" key={t.id}>
      <span className="num" title="Priority score out of 100">{t.score}</span>
      <div><a className="ft" href={link(t.id)}>{t.title}</a><span className="s">{t.status === 'snoozed' ? time.until(t.snoozed_until) : t.status === 'done' ? time.done(t.done_at) : reasons(t).join(' · ')}</span></div>
      <Who id={t.owner_id} data={data} />
      <Actions task={t} data={data} act={act} />
    </article>
  );
  return (
    <main className="main">
      <h1 className="title">Priority feed</h1>
      <p className="meta">{open.length ? 'Ranked by what it costs if you wait. Every score can be opened and checked.' : `Checked at ${time.clock(time.now)}`}</p>
      <div className="chips" role="group" aria-label="Filter the feed">
        {Object.entries(tabs).map(([l, xs]) => <button type="button" key={l} aria-pressed={tab === l} className={`chip${tab === l ? ' chip-on' : ''}`} onClick={() => setTab(l)}>{l} <span>{xs.length}</span></button>)}
      </div>
      {banded && ['now', 'today', 'later'].map((b) => {
        const xs = list.filter((t) => t.band === b), hidden = b === 'later' && !more ? xs.length - FEW : 0;
        return xs.length > 0 && (
          <section key={b}>
            <h2 className={`band band-${b}`}>{BANDS[b]}<span className="band-s">{NOTE[b]}</span></h2>
            {(hidden > 0 ? xs.slice(0, FEW) : xs).map(row)}
            {hidden > 0 && <button type="button" className="btn more" onClick={() => setMore(true)}>Show {hidden} more</button>}
          </section>
        );
      })}
      {!banded && list.map(row)}
      {!list.length && tab === 'All' && (
        <section className="empty">
          <h2 className="h1" style={{ margin: 0 }}>You are clear for today</h2>
          <p className="para">{data.blocked.length ? 'Nothing is left in your feed. Some people are still blocked by snoozed work.' : 'Nobody is blocked and nothing is waiting on you.'}{snoozed.length > 0 && ' Snoozed work is kept in its own list.'}</p>
          <div className="acts"><button type="button" className="btn btn-main" onClick={() => setTab('Done')}>See what got done</button>{snoozed.length > 0 && <button type="button" className="btn" onClick={() => setTab('Snoozed')}>View snoozed work</button>}</div>
        </section>
      )}
      {!list.length && tab !== 'All' && <p className="none">{NONE[tab]}</p>}
    </main>
  );
}
