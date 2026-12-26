import { useState } from 'react';
import { ME, NOW } from '../data/seed.js';
import { BANDS, reasons } from '../lib/priority.js';
import { clock } from '../lib/format.js';
import { Who, Actions, link } from './Bits.jsx';

const NOTE = { now: '60 points and above', today: '35 to 59 points', later: 'Below 35 points' };

export default function Feed({ data, act }) {
  const [tab, setTab] = useState('All');
  const { open, snoozed, done } = data;
  const tabs = {
    All: open,
    'Waiting on you': open.filter((i) => i.waitingOn === ME),
    'Blocking someone': open.filter((i) => i.blocks.length),
    'No owner': open.filter((i) => !i.owner),
    Snoozed: snoozed,
    Done: done,
  };
  const list = tabs[tab];
  const banded = tab !== 'Snoozed' && tab !== 'Done';
  const row = (i) => (
    <article className="frow" key={i.id}>
      <span className="num" title="Priority score out of 100">{i.score}</span>
      <div><a className="ft" href={link(i.id)}>{i.title}</a><span className="s">{i.status === 'snoozed' ? `Snoozed until ${i.snoozedUntil}` : i.status === 'done' ? `Done at ${clock(i.doneAt)}` : reasons(i).join(' · ')}</span></div>
      <Who id={i.owner} />
      <Actions item={i} load={data.load} act={act} />
    </article>
  );
  return (
    <main className="main">
      <h1 className="title">Priority feed</h1>
      <p className="meta">{open.length ? 'Ranked by what it costs if you wait. Open any item to check its score.' : `Checked at ${clock(NOW)}`}</p>
      <div className="chips" role="group" aria-label="Filter the feed">
        {Object.entries(tabs).map(([l, xs]) => <button type="button" key={l} aria-pressed={tab === l} className={`chip${tab === l ? ' chip-on' : ''}`} onClick={() => setTab(l)}>{l} <span>{xs.length}</span></button>)}
      </div>
      {banded && ['now', 'today', 'later'].map((b) => {
        const xs = list.filter((i) => i.band === b);
        return xs.length > 0 && <section key={b}><h2 className={`band band-${b}`}>{BANDS[b]}<span className="band-s">{NOTE[b]}</span></h2>{xs.map(row)}</section>;
      })}
      {!banded && list.map(row)}
      {!list.length && tab === 'All' && (
        <section className="empty">
          <h2 className="h1" style={{ margin: 0 }}>You are clear for today</h2>
          <p className="para">{data.blocked.length ? 'Nothing is left in your feed. Some people are still blocked by snoozed work.' : 'Nobody is blocked and nothing is waiting on you.'}{snoozed.length > 0 && ' Snoozed work is kept in its own list.'}</p>
          <div className="acts"><button type="button" className="btn btn-main" onClick={() => setTab('Done')}>See what got done</button>{snoozed.length > 0 && <button type="button" className="btn" onClick={() => setTab('Snoozed')}>View snoozed work</button>}</div>
        </section>
      )}
      {!list.length && tab !== 'All' && <p className="none">{{ 'Waiting on you': 'Nothing is waiting on you.', 'Blocking someone': 'No open work is blocking anyone.', 'No owner': 'Everything has an owner.', Snoozed: 'Nothing is snoozed.', Done: 'Nothing finished yet today.' }[tab]}</p>}
    </main>
  );
}
