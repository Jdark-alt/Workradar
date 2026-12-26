// One person's work. My work and the person page share it, so both people see the same thing.
import { personWork } from '../lib/work.js';
import { first } from '../lib/words.js';
import { Chain, link } from './Bits.jsx';
import Summary from './Summary.jsx';

function Task({ task: t, data, act }) {
  const done = t.status === 'done', { time } = data;
  const note = t.status === 'in_progress' ? 'In progress' : t.status === 'snoozed' ? time.until(t.snoozed_until) : null;
  return (
    <div className="todo">
      {act
        ? <button type="button" className={`tick${done ? ' tick-on' : ''}`} aria-label={`${done ? 'Bring back' : 'Mark done'}: ${t.title}`} onClick={() => act({ type: done ? 'reopen' : 'done', id: t.id })} />
        : <span className={`dot${done ? ' dot-done' : ''}`} />}
      <div><a className="ft" href={link(t.id)}>{t.title}</a>{note && <span className="s">{note}</span>}</div>
      <span><span className="from">{t.source}</span></span>
      <span>{done ? time.done(t.done_at) : time.short(t.due_at)}</span>
      <span>{t.hours === null ? '' : `${Number(t.hours)} h`}</span>
    </div>
  );
}

// act is left out on the person page: there are no check buttons there.
export default function WorkList({ person, data, act, button }) {
  const w = personWork(data, person.id), mine = person.id === data.me.id, who = first(person.name);
  const list = (tasks, none) => (tasks.length ? tasks.map((t) => <Task key={t.id} task={t} data={data} act={act} />) : <p className="none">{none}</p>);
  return (
    <>
      <Summary person={person} data={data} />
      {(w.waitingOn.length > 0 || w.waitingFor.length > 0) && (
        <div className="duo">
          {w.waitingOn.length > 0 && <section><h2 className="h3">Waiting on {mine ? 'you' : who}</h2>{w.waitingOn.map((t) => <Chain key={t.id} task={t} data={data} />)}</section>}
          {w.waitingFor.length > 0 && <section><h2 className="h3">{mine ? 'You are' : `${who} is`} waiting for</h2>{w.waitingFor.map((t) => <Chain key={t.id} task={t} data={data} who={[person.id]} />)}</section>}
        </div>
      )}
      <section>
        <div className="head"><h2 className="h3">Today</h2>{button}</div>
        {list(w.today, 'Nothing planned for today.')}
      </section>
      <section><h2 className="h3">Later</h2>{list(w.later, 'Nothing planned after today.')}</section>
      {w.done.length > 0 && <section><h2 className="h3">Done today</h2>{list(w.done)}</section>}
    </>
  );
}
