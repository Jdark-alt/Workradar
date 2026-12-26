import { personWork } from '../lib/work.js';
import { first } from '../lib/words.js';
import AddTask from './AddTask.jsx';
import WorkList from './WorkList.jsx';

export default function Person({ person, data, add }) {
  const { hours } = personWork(data, person.id);
  return (
    <main className="main">
      <a className="link" href="#team">Back to team</a>
      <div className="head" style={{ marginTop: 14 }}>
        <div><h1 className="title">{person.name}</h1><p className="meta">{person.job} · {hours} open {hours === 1 ? 'hour' : 'hours'}</p></div>
        <AddTask data={data} add={add} owner={person.id} label={person.id === data.me.id ? 'Add a task' : `Give ${first(person.name)} a task`} />
      </div>
      <div style={{ marginTop: 22 }}><WorkList person={person} data={data} /></div>
    </main>
  );
}
