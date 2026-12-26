import AddTask from './AddTask.jsx';
import WorkList from './WorkList.jsx';

export default function MyWork({ data, act, add }) {
  const n = data.open.filter((t) => t.owner_id === data.me.id).length;
  return (
    <main className="main">
      <h1 className="title">My work</h1>
      <p className="meta">{n ? `${n} open ${n === 1 ? 'task' : 'tasks'}` : 'No open tasks'} from Slack, Jira, GitHub, email and your own list</p>
      <div style={{ marginTop: 22 }}><WorkList person={data.me} data={data} act={act} button={<AddTask data={data} add={add} main />} /></div>
    </main>
  );
}
