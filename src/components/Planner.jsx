// Which day each task is planned for. “Plan for” is a menu, so it works with a keyboard and on a phone.
import { useEffect, useRef } from 'react';
import { FULL_DAY, week } from '../lib/work.js';
import { lower } from '../lib/words.js';
import { Menu, link } from './Bits.jsx';
import AddTask from './AddTask.jsx';

const hoursText = ({ tasks, hours }) => (!tasks.length ? 'nothing planned' : hours ? `${hours} h planned` : 'no hours set');

export default function Planner({ data, act, add }) {
  const { days, later, unplanned } = week(data, data.me.id);
  const { time } = data;
  // The card moves to another column, so take the keyboard along with it.
  const moved = useRef(null);
  useEffect(() => { if (moved.current) { document.getElementById(`plan-${moved.current}`)?.focus({ preventScroll: true }); moved.current = null; } });
  const plan = (task, date, said) => { moved.current = task.id; act({ type: 'plan', id: task.id, date, said }); };

  const card = (t, left, note) => (
    <article className="card" key={t.id}>
      <a className="t card-t" href={link(t.id)}>{t.title}</a>
      <span className="s">{t.hours === null ? '' : `${Number(t.hours)} h · `}{t.source}</span>
      <span className="s">{time.short(t.due_at)}</span>
      {note && <span className="s">{note}</span>}
      <Menu label="Plan for" id={`plan-${t.id}`} describe={t.title} className={`plan${left ? ' menu-left' : ''}`}>
        {days.filter((d) => d.date !== t.planned_for).map((d) => (
          <button type="button" key={d.date} onClick={() => plan(t, d.date, `Planned for ${d.n < 2 ? lower(d.name) : d.name}`)}><span>{d.name}</span><span className="s">{hoursText(d)}</span></button>
        ))}
        {t.planned_for && <button type="button" onClick={() => plan(t, null, 'Moved to not planned')}>Not planned</button>}
      </Menu>
    </article>
  );
  const extra = (title, tasks, note) => tasks.length > 0 && (
    <section className="dayc spare"><h2 className="t">{title}</h2><div className="cards">{tasks.map((t) => card(t, true, note?.(t)))}</div></section>
  );
  return (
    <main className="main">
      <div className="head">
        <div><h1 className="title">Planner</h1><p className="meta">Choose the day you will work on each task</p></div>
        <AddTask data={data} add={add} main />
      </div>
      <div className="week">
        {days.map((d) => (
          <section className={`dayc${d.n ? '' : ' dayc-now'}`} key={d.date}>
            <h2 className="t">{d.name}</h2>
            <span className="s">{time.dayDate(d.n)} · {hoursText(d)}</span>
            {d.hours > FULL_DAY && <span className="over">Over {FULL_DAY} hours</span>}
            {d.tasks.map((t) => card(t, d.n < 3, t.planned_for < d.date ? `Planned for ${lower(time.dayName(time.daysTo(t.planned_for)))}` : null))}
          </section>
        ))}
      </div>
      {extra('Not planned', unplanned)}
      {extra(`After ${days.at(-1).name}`, later, (t) => `Planned for ${time.dayName(time.daysTo(t.planned_for))}`)}
    </main>
  );
}
