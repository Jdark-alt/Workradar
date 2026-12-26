// One row for each person. Blocked people come first, then by name. Never sort or score people by output.
import { crew } from '../lib/work.js';
import { initials } from '../lib/words.js';
import { link } from './Bits.jsx';

export default function Team({ data }) {
  const { time, call } = data;
  return (
    <main className="main">
      <h1 className="title">Team</h1>
      <p className="meta">Blocked people first, then by name. Nobody is ranked by output.</p>
      <div style={{ marginTop: 22 }} role="table" aria-label="Team">
        <div className="team thead" role="row">{['Person', 'Working on', 'Waiting for', 'Open', 'Next due'].map((h) => <span role="columnheader" key={h}>{h}</span>)}</div>
        {crew(data).map(({ person: p, doing, stuck, hours, next }) => (
          <div className="team" role="row" key={p.id}>
            <span role="rowheader"><a className="who" href={`#person-${p.id}`}><span className="av" aria-hidden="true">{initials(p.name)}</span><span><span className="t">{p.name}</span><span className="s">{p.job}</span></span></a></span>
            <span role="cell" data-label="Working on">{doing ? <><a href={link(doing.id)}>{doing.title}</a>{doing.status === 'todo' && <span className="s">Not started</span>}</> : <span className="s">Nothing open</span>}</span>
            <span role="cell" data-label="Waiting for">
              {stuck.length
                ? <><span className="badge">{call(stuck[0].waiting_on ?? stuck[0].owner_id)}{stuck[0].blocked_since && `, ${time.waited(stuck[0].blocked_since)}`}</span><span className="s"><a href={link(stuck[0].id)}>{stuck[0].title}</a></span>{stuck.length > 1 && <span className="s">and {stuck.length - 1} more</span>}</>
                : <span className="s">Nobody</span>}
            </span>
            <span role="cell" data-label="Open">{hours} h</span>
            <span role="cell" data-label="Next due">{next ? time.short(next.due_at) : <span className="s">Nothing</span>}</span>
          </div>
        ))}
      </div>
    </main>
  );
}
