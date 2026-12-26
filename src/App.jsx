import { useEffect, useMemo, useState } from 'react';
import { home, resolve } from './lib/routes.js';
import { SessionProvider, useSession } from './lib/session.jsx';
import { useWork, view } from './lib/work.js';
import { initials } from './lib/words.js';
import { Mark, Lens, Menu } from './components/Bits.jsx';
import SignIn from './components/SignIn.jsx';
import Today from './components/Today.jsx';
import Feed from './components/Feed.jsx';
import Detail from './components/Detail.jsx';
import Search from './components/Search.jsx';
import MyWork from './components/MyWork.jsx';
import Planner from './components/Planner.jsx';
import Team from './components/Team.jsx';
import Person from './components/Person.jsx';

const route = () => window.location.hash.slice(1).toLowerCase();
const go = (to) => { window.location.hash = to; };
const STATES = { normal: 'Sample day', clear: 'Everything done', partial: 'One tool is down', down: 'Nothing loads' };
const SAID = { assign: 'Assigned', done: 'Marked done', snooze: 'Snoozed', reopen: 'Brought back', start: 'Started', pause: 'Paused' };
const TITLES = { today: 'Today', feed: 'Priority feed', team: 'Team', work: 'My work', planner: 'Planner', search: 'Search', connections: 'Connections' };

// Screens that are still to be built.
const Soon = ({ title }) => <main className="main"><h1 className="title">{title}</h1><p className="meta">This screen is not built yet.</p></main>;

function Notice({ title, text, children }) {
  return <main className="main"><section className="fail" role="alert"><h1 className="h1" style={{ margin: 0 }}>{title}</h1><p className="para">{text}</p><div className="acts">{children}</div></section></main>;
}

function Gate() {
  const { status, me, problem, signOut, retry } = useSession();
  if (status === 'out') return <SignIn />;
  if (status === 'in') return <Shell key={me.id} me={me} signOut={signOut} />;
  if (status === 'loading') return <p className="opening" role="status">Opening WorkRadar</p>;
  const out = <button type="button" className="btn" onClick={signOut}>Sign out</button>;
  return problem === 'team'
    ? <Notice title="This account is not on a team" text="Sign in with an account that belongs to a team.">{out}</Notice>
    : <Notice title="We could not load your account" text="WorkRadar cannot reach its database right now. Nothing has been lost."><button type="button" className="btn btn-main" onClick={retry}>Try again</button>{out}</Notice>;
}

export default function App() {
  return <SessionProvider><Gate /></SessionProvider>;
}

function Shell({ me, signOut }) {
  const manager = me.access === 'manager';
  const { raw, failed, reload, fresh, act: change, add: insert } = useWork(me);
  const [asked, setAsked] = useState(route);
  const page = resolve(asked, me.access);
  const [query, setQuery] = useState('');
  const [demo, setDemo] = useState('normal');
  const [toast, setToast] = useState(null);

  useEffect(() => { const on = () => { setAsked(route()); window.scrollTo(0, 0); }; window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  // Correct the address when it was not one this person can open, without adding a step to the Back button.
  useEffect(() => { if (asked !== page) { history.replaceState(null, '', `#${page}`); setAsked(page); } }, [asked, page]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 7000); return () => clearTimeout(t); }, [toast]);

  const shown = useMemo(() => {
    if (!raw) return null;
    if (demo !== 'clear') return { ...view(raw, me), fresh };
    return view({ ...raw, tasks: raw.tasks.map((t) => ({ ...t, status: 'done', done_at: t.done_at ?? raw.now })) }, me);
  }, [raw, me, demo, fresh]);

  // “Everything done” only pretends, so nothing can be changed from it.
  const act = demo === 'clear' ? null : (action) => {
    const { saved, undo } = change(action);
    setToast({ text: action.said ?? SAID[action.type], undo: () => { setToast(null); check(undo()); } });
    check(saved);
  };
  const check = async (saved) => { if (!await saved) setToast({ text: 'We could not save that. Check your connection and try again.' }); };
  const add = async (values) => { const ok = await insert(values); if (ok) setToast({ text: 'Task added' }); return ok; };
  const person = page.startsWith('person-') && shown?.team.find((p) => `person-${p.id}` === page);
  const task = shown?.all.find((t) => t.id.toLowerCase() === page);
  const onItem = page.startsWith('wr-');
  const tab = (to, label) => <a className={`tab${page === to || (onItem && to === 'feed') || (page.startsWith('person-') && to === 'team') ? ' tab-on' : ''}`} aria-current={page === to ? 'page' : undefined} href={`#${to}`}>{label}</a>;

  return (
    <div className="page">
      <header className="top">
        <a className="brand" href={`#${home(me.access)}`}><Mark />WorkRadar</a>
        <nav className="nav" aria-label="Main">{manager ? <>{tab('today', 'Today')}{tab('feed', 'Priority feed')}{tab('team', 'Team')}</> : <>{tab('work', 'My work')}{tab('planner', 'Planner')}</>}</nav>
        {page === 'search' ? <span style={{ flex: 1 }} /> : (
          <label className="find"><Lens /><input className="find-in" type="search" aria-label="Search work, people and messages" placeholder="Search work, people and messages" value={query} onChange={(e) => { setQuery(e.target.value); go('search'); }} onKeyDown={(e) => { if (e.key === 'Enter') go('search'); }} /></label>
        )}
        <Menu className="me" button="me-btn" label={<><span className="av" aria-hidden="true">{initials(me.name)}</span><span className="me-name">{me.name}</span></>}>
          <button type="button" onClick={signOut}>Sign out</button>
        </Menu>
      </header>
      {demo === 'partial' && <div className="warn" role="status"><span>Slack is not responding. Everything else is up to date.</span><button type="button" className="btn" onClick={() => setDemo('normal')}>Try again</button></div>}
      {demo === 'down' || failed ? (
        <main className="main"><h1 className="title">{TITLES[page] ?? 'WorkRadar'}</h1><section className="fail" style={{ marginTop: 24 }} role="alert"><h2 className="h1" style={{ margin: 0 }}>We could not load your work</h2><p className="para">WorkRadar cannot reach your tools right now. Nothing has been lost, and actions you already took are saved.</p><div className="acts"><button type="button" className="btn btn-main" onClick={() => { setDemo('normal'); reload(); }}>Try again</button></div></section></main>
      ) : !shown ? <p className="opening" role="status">Loading your work</p>
        : page === 'today' ? <Today data={shown} />
        : page === 'feed' ? <Feed data={shown} act={act} />
        : page === 'work' ? <MyWork data={shown} act={act} add={add} />
        : page === 'planner' ? <Planner data={shown} act={act} add={add} />
        : page === 'team' ? <Team data={shown} />
        : person ? <Person key={person.id} person={person} data={shown} add={add} />
        : page === 'search' ? <Search data={shown} query={query} setQuery={setQuery} />
        : task ? <Detail key={task.id} task={task} data={shown} act={act} />
        : onItem ? <Notice title="We could not find that task" text="It may have been removed, or it belongs to someone else."><a className="btn btn-main" href={`#${home(me.access)}`}>{manager ? 'Go to Today' : 'Go to My work'}</a></Notice>
        : page.startsWith('person-') ? <Notice title="We could not find that person" text="They may not be on your team."><a className="btn btn-main" href="#team">Go to Team</a></Notice>
        : <Soon title={TITLES[page]} />}
      <footer className="foot">
        <span>Sample data for a made-up team.{raw?.settings.demo_now && shown ? ` The clock is fixed at ${shown.time.clock(shown.time.now)}.` : ''}</span>
        {manager && <label>Demo view <select value={demo} onChange={(e) => setDemo(e.target.value)}>{Object.entries(STATES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>}
      </footer>
      {toast && <div className="toast" role="status">{toast.text}{toast.undo && <button type="button" className="plain" onClick={toast.undo}>Undo</button>}</div>}
    </div>
  );
}
