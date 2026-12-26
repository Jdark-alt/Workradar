import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { empty, load, reducer, save, view } from './lib/store.js';
import { briefingPrompt, readBriefing, rulesBriefing } from './lib/briefing.js';
import { askAI } from './lib/ai.js';
import { Mark, Lens } from './components/Bits.jsx';
import Today from './components/Today.jsx';
import Feed from './components/Feed.jsx';
import Detail from './components/Detail.jsx';
import Search from './components/Search.jsx';

const route = () => window.location.hash.slice(1).toLowerCase() || 'today';
const go = (to) => { window.location.hash = to; };
const CACHE = 'workradar-briefing-v1';
const cached = () => { try { return JSON.parse(localStorage.getItem(CACHE)); } catch { return null; } };

const STATES = { normal: 'Sample day', clear: 'Everything done', partial: 'One tool is down', down: 'Nothing loads', noai: 'AI unavailable' };

// Shows the rule-written briefing straight away and swaps in Claude's when it arrives and passes the check.
function useBriefing(data, off) {
  const key = data.open.map((i) => `${i.id}:${i.owner}`).join();
  const [ai, setAi] = useState(cached);
  const [status, setStatus] = useState('idle');
  const turn = useRef(0);
  const write = useCallback(async () => {
    const mine = ++turn.current;
    if (off) { setStatus('unavailable'); return; }
    setStatus('loading');
    try {
      const next = { ...readBriefing(await askAI(briefingPrompt(data.open, data.events)), data.open), key, ids: data.open.map((i) => i.id) };
      if (turn.current !== mine) return;
      setAi(next); setStatus('idle');
      try { localStorage.setItem(CACHE, JSON.stringify(next)); } catch { /* not saved */ }
    } catch (e) { if (turn.current === mine) { setAi(null); setStatus(e.message === 'unavailable' || e.code === 'not_granted' ? 'unavailable' : 'failed'); } }
  }, [data, key, off]);
  const started = useRef(false);
  useEffect(() => { if (!started.current && data.open.length && !ai) { started.current = true; write(); } }, [ai, data, write]);
  const rules = { ...rulesBriefing(data.open), ids: data.open.map((i) => i.id), stale: false };
  if (!data.open.length) return { ...rules, by: 'rules', refresh: write };
  if (off || !ai || status === 'loading') return { ...rules, by: off ? 'rules' : status === 'loading' ? 'loading' : status === 'failed' ? 'failed' : 'rules', refresh: write };
  return { ...ai, by: 'ai', count: ai.ids.length, stale: ai.key !== key, refresh: write };
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, empty, load);
  const [page, setPage] = useState(route);
  const [query, setQuery] = useState('');
  const [demo, setDemo] = useState('normal');
  const [toast, setToast] = useState(null);

  useEffect(() => { const on = () => { setPage(route()); window.scrollTo(0, 0); }; window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  useEffect(() => save(state), [state]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 7000); return () => clearTimeout(t); }, [toast]);

  const shown = useMemo(() => {
    const v = view(state);
    return demo === 'clear' ? { ...v, open: [], snoozed: [], blocked: [], done: v.all.map((i) => ({ ...i, status: 'done', doneAt: i.doneAt ?? 16 * 60 })) } : v;
  }, [state, demo]);
  const brief = useBriefing(shown, demo === 'noai');

  const act = (action) => {
    dispatch(action);
    setToast({ assign: 'Assigned', done: 'Marked done', snooze: 'Snoozed', reopen: 'Brought back' }[action.type]);
  };
  const item = shown.all.find((i) => i.id.toLowerCase() === page);
  const tab = (to, label) => <a className={`tab${page === to ? ' tab-on' : ''}`} aria-current={page === to ? 'page' : undefined} href={`#${to}`}>{label}</a>;

  return (
    <div className="page">
      <header className="top">
        <a className="brand" href="#today"><Mark />WorkRadar</a>
        <nav className="nav" aria-label="Main">{tab('today', 'Today')}{tab('feed', 'Priority feed')}</nav>
        {page === 'search' ? <span style={{ flex: 1 }} /> : (
          <label className="find"><Lens /><input className="find-in" type="search" aria-label="Search work, people and messages" placeholder="Search work, people and messages" value={query} onChange={(e) => { setQuery(e.target.value); go('search'); }} onKeyDown={(e) => { if (e.key === 'Enter') go('search'); }} /></label>
        )}
        <div className="me"><span className="av" aria-hidden="true">AR</span><span>Ananya Rao</span></div>
      </header>
      {demo === 'partial' && <div className="warn" role="status"><span>Slack is not responding. Everything else is up to date.</span><button type="button" className="btn" onClick={() => setDemo('normal')}>Try again</button></div>}
      {demo === 'down' ? (
        <main className="main"><h1 className="title">WorkRadar</h1><section className="fail" style={{ marginTop: 24 }} role="alert"><h2 className="h1" style={{ margin: 0 }}>We could not load your work</h2><p className="para">WorkRadar cannot reach your tools right now. Nothing has been lost, and actions you already took are saved.</p><div className="acts"><button type="button" className="btn btn-main" onClick={() => setDemo('normal')}>Try again</button></div></section></main>
      ) : page === 'feed' ? <Feed data={shown} act={act} />
        : page === 'search' ? <Search data={shown} query={query} setQuery={setQuery} />
        : item ? <Detail item={demo === 'clear' ? shown.done.find((i) => i.id === item.id) : item} data={shown} act={act} aiOff={demo === 'noai'} />
        : <Today data={shown} brief={brief} />}
      <footer className="foot">
        <span>Sample data for a made-up team. The clock is fixed at 4:10 PM.</span>
        <label>Demo view <select value={demo} onChange={(e) => setDemo(e.target.value)}>{Object.entries(STATES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <button type="button" className="plain" onClick={() => { dispatch({ type: 'reset' }); setDemo('normal'); setToast(null); }}>Reset sample data</button>
      </footer>
      {toast && <div className="toast" role="status">{toast}<button type="button" className="plain" onClick={() => { dispatch({ type: 'undo' }); setToast(null); }}>Undo</button></div>}
    </div>
  );
}
