import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { first, initials, lower, snoozeTimes } from '../lib/words.js';
import { isOpen } from '../lib/work.js';

export const Mark = () => (
  <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><path d="M3 19h7l6-12h7" fill="none" stroke="#14171c" strokeWidth="4" /><circle cx="16" cy="7" r="4.5" fill="#cf1f14" /></svg>
);
export const Lens = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="#565d68" strokeWidth="2" /><path d="M13 13l5 5" stroke="#565d68" strokeWidth="2" /></svg>
);
export const Who = ({ id, data }) => (id
  ? <span className="who"><span className="av" aria-hidden="true">{initials(data.name(id))}</span>{data.call(id)}</span>
  : <span className="who"><span className="av av-none" aria-hidden="true">?</span>No owner</span>);
export const link = (id) => `#${id.toLowerCase()}`;

// Who is stuck, for how long, and on whom.
export function Chain({ task: t, data: { time, call }, who = t.waiting }) {
  return (
    <a className="chain" href={link(t.id)}>
      <span className="rail"><span>{who.map(call).join(', ')}</span><span className="track" /><span className="wait">{t.blocked_since ? `waiting ${time.waited(t.blocked_since)} for` : 'waiting for'}</span><span className="track" /><span>{call(t.waiting_on ?? t.owner_id)}</span></span>
      <span className="s">{t.title}{t.status === 'snoozed' ? ` (${lower(time.until(t.snoozed_until))})` : ''}</span>
    </a>
  );
}

export function Menu({ label, className = '', button = 'btn', id, describe, children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') { setOpen(false); ref.current.querySelector('button').focus(); } };
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  // Keep the menu inside the window, whichever side of it the button is on.
  useLayoutEffect(() => {
    if (!open) return;
    const menu = ref.current.querySelector('.menu'), { left, right } = menu.getBoundingClientRect(), edge = document.documentElement.clientWidth - 8;
    menu.style.translate = `${right > edge ? edge - right : Math.max(0, 8 - left)}px`;
    menu.scrollIntoView({ block: 'nearest' });
  }, [open]);
  return (
    <span className={`menu-wrap ${className}`} ref={ref}>
      <button type="button" className={button} id={id} aria-label={describe && `${label}: ${describe}`} aria-expanded={open} onClick={() => setOpen(!open)}>{label}</button>
      {open && <div className="menu" onClick={(e) => { if (e.target.closest('button')) setOpen(false); }}>{children}</div>}
    </span>
  );
}

// A manager can change any team task. A member can change their own, but not hand it on.
export const canChange = (task, data) => data.manager || task.owner_id === data.me.id;

// long: the item page, where the main button can sit in the box above.
export function Actions({ task, data, act, long, boxed }) {
  if (!act || !canChange(task, data)) return null;
  if (!isOpen(task)) return <div className="acts"><button type="button" className="btn" onClick={() => act({ type: 'reopen', id: task.id })}>Bring back</button></div>;
  const stuck = task.waiting.map((p) => first(data.name(p))).join(' and ');
  return (
    <div className="acts">
      {data.manager && <Menu label={!long ? 'Assign' : task.owner_id ? 'Assign to someone else' : 'Assign to someone'} className={long ? 'menu-left' : ''}>
        {data.team.filter((p) => p.id !== task.owner_id && !task.waiting.includes(p.id)).sort((a, b) => data.load[a.id] - data.load[b.id]).map((p) => (
          <button type="button" key={p.id} onClick={() => act({ type: 'assign', id: task.id, to: p.id })}>
            <span>{p.id === data.me.id ? 'You' : p.name}</span><span className="s">{data.load[p.id]} open</span>
          </button>
        ))}
      </Menu>}
      {long && task.owner_id === data.me.id && (task.status === 'todo'
        ? <button type="button" className="btn" onClick={() => act({ type: 'start', id: task.id })}>Start</button>
        : <button type="button" className="btn" onClick={() => act({ type: 'pause', id: task.id })}>Pause</button>)}
      <Menu label="Snooze" className={long ? 'menu-left' : ''}>
        {snoozeTimes(data.time).map(([l, until]) => <button type="button" key={l} onClick={() => act({ type: 'snooze', id: task.id, until })}>{l}</button>)}
        {stuck && <p className="s" style={{ whiteSpace: 'normal', padding: '8px 10px' }}>{stuck} will stay blocked while this is snoozed.</p>}
      </Menu>
      {!boxed && <Done task={task} act={act} main={long} />}
    </div>
  );
}
export const Done = ({ task, act, main }) => <button type="button" className={`btn${main ? ' btn-main' : ''}`} onClick={() => act({ type: 'done', id: task.id })}>Mark done</button>;
