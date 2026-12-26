import { useEffect, useRef, useState } from 'react';
import { people, ME } from '../data/seed.js';
import { initials, first } from '../lib/format.js';

export const Mark = () => (
  <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><path d="M3 19h7l6-12h7" fill="none" stroke="#14171c" strokeWidth="4" /><circle cx="16" cy="7" r="4.5" fill="#cf1f14" /></svg>
);
export const Lens = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="#565d68" strokeWidth="2" /><path d="M13 13l5 5" stroke="#565d68" strokeWidth="2" /></svg>
);
export const Who = ({ id }) => (id
  ? <span className="who"><span className="av" aria-hidden="true">{initials(people[id].name)}</span>{id === ME ? 'You' : first(people[id].name)}</span>
  : <span className="who"><span className="av av-none" aria-hidden="true">?</span>No owner</span>);
export const link = (id) => `#${id.toLowerCase()}`;

export function Menu({ label, className = '', button = 'btn', children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') { setOpen(false); ref.current.querySelector('button').focus(); } };
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <span className={`menu-wrap ${className}`} ref={ref}>
      <button type="button" className={button} aria-expanded={open} onClick={() => setOpen(!open)}>{label}</button>
      {open && <div className="menu" onClick={(e) => { if (e.target.closest('button')) setOpen(false); }}>{children}</div>}
    </span>
  );
}

const SNOOZE = [['Later today', '6:00 PM today'], ['Tomorrow morning', '9:00 AM tomorrow'], ['Next week', 'next week']];

export function Actions({ item, load, act, long }) {
  if (item.status !== 'open') return <div className="acts"><button type="button" className="btn" onClick={() => act({ type: 'reopen', id: item.id })}>Bring back</button></div>;
  const stuck = item.blocks.map((b) => first(people[b].name)).join(' and ');
  return (
    <div className="acts">
      <Menu label="Assign" className={long ? 'menu-left' : ''}>
        {Object.keys(people).filter((p) => p !== item.owner && !item.blocks.includes(p)).sort((a, b) => load[a] - load[b]).map((p) => (
          <button type="button" key={p} onClick={() => act({ type: 'assign', id: item.id, to: p })}>
            <span>{p === ME ? 'You' : people[p].name}</span><span className="s">{load[p]} open</span>
          </button>
        ))}
      </Menu>
      <Menu label="Snooze" className={long ? 'menu-left' : ''}>
        {SNOOZE.map(([l, until]) => <button type="button" key={l} onClick={() => act({ type: 'snooze', id: item.id, until })}>{l}</button>)}
        {stuck && <p className="s" style={{ whiteSpace: 'normal', padding: '8px 10px' }}>{stuck} will stay blocked while this is snoozed.</p>}
      </Menu>
      <button type="button" className={`btn${long ? ' btn-main' : ''}`} onClick={() => act({ type: 'done', id: item.id })}>Mark done</button>
    </div>
  );
}
