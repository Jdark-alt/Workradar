// The form for adding a task. A manager also chooses who owns it.
import { useEffect, useRef, useState } from 'react';

export default function AddTask({ data, add, owner, label = 'Add a task', main }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={`btn${main ? ' btn-main' : ''}`} onClick={() => setOpen(true)}>{label}</button>
      {open && <Form data={data} add={add} owner={owner} title={label} close={() => setOpen(false)} />}
    </>
  );
}

function Form({ data, add, owner, title, close }) {
  const { me, manager, team, time } = data;
  const box = useRef(null);
  const [problem, setProblem] = useState(null);
  const [busy, setBusy] = useState(false);
  // The browser's own dialog keeps the keyboard inside, closes on Escape and gives focus back.
  useEffect(() => { const d = box.current; d.showModal(); return () => d.close(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    if (!f.title.trim()) { setProblem('Give the task a title.'); return; }
    setBusy(true); setProblem(null);
    const saved = await add({
      title: f.title.trim(), owner_id: manager ? f.owner || null : me.id, created_by: me.id,
      due_at: time.moment(f.due, f.time), planned_for: f.planned || null, hours: f.hours === '' ? null : Number(f.hours),
    });
    if (saved) close();
    else { setBusy(false); setProblem('We could not save that. Check your connection and try again.'); }
  };

  return (
    <dialog className="sheet" ref={box} aria-labelledby="add-title" onCancel={(e) => { e.preventDefault(); if (!busy) close(); }}>
      <form onSubmit={submit}>
        <h2 className="h2" id="add-title">{title}</h2>
        <label className="field">Title<input className="input" name="title" required maxLength={160} autoComplete="off" autoFocus /></label>
        {manager && (
          <label className="field">Owner<select className="input" name="owner" defaultValue={owner ?? ''}>
            <option value="">No owner</option>
            {team.map((p) => <option key={p.id} value={p.id}>{p.id === me.id ? 'You' : p.name}</option>)}
          </select></label>
        )}
        <div className="pair">
          <label className="field">Due date<input className="input" type="date" name="due" required min={time.date(0)} /></label>
          <label className="field">Due time<input className="input" type="time" name="time" required defaultValue="17:00" /></label>
          <label className="field">Planned day, optional<input className="input" type="date" name="planned" min={time.date(0)} /></label>
          <label className="field">Hours, optional<input className="input" type="number" name="hours" min="0" max="99" step="0.5" inputMode="decimal" /></label>
        </div>
        {problem && <p className="wrong" role="alert">{problem}</p>}
        <div className="acts" style={{ marginTop: 22 }}>
          <button type="submit" className="btn btn-main" disabled={busy}>{busy ? 'Adding' : 'Add task'}</button>
          <button type="button" className="btn" disabled={busy} onClick={close}>Cancel</button>
        </div>
      </form>
    </dialog>
  );
}
