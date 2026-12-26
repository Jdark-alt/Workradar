// The summary of one person's work. The ranking rules write it for now.
import { useMemo } from 'react';
import { fallback } from '../../supabase/functions/_shared/summary.js';
import { parseLinks } from '../lib/briefing.js';
import { first } from '../lib/words.js';
import { link } from './Bits.jsx';

export default function Summary({ person, data }) {
  const { open, done, people, me, time, timeZone } = data;
  const manager = people.find((p) => p.id === (person.access === 'manager' ? person.id : person.manager_id));
  const { headline, sentences } = useMemo(() => fallback({ tasks: [...open, ...done], people, person, manager, now: time.now, timeZone }), [open, done, people, person, manager, time, timeZone]);
  const ids = new Set(data.all.map((t) => t.id));
  const other = person.id === me.id ? manager : person;
  return (
    <section className="sum" aria-label="Summary">
      <p className="meta">Summary at {time.clock(time.now)}</p>
      <h2 className="sum-h">{headline}</h2>
      <p className="para">{sentences.map((s, n) => (
        <span key={n}>{parseLinks(s, ids).map((p, k) => (p.id ? <a key={k} className="ref" href={link(p.id)}>{p.text}</a> : p.text))} </span>
      ))}</p>
      <div className="byline"><span>Written by the ranking rules.{other.id !== me.id && ` ${first(other.name)} sees this same summary.`}</span></div>
    </section>
  );
}
