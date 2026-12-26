import { useState } from 'react';
import { db } from '../lib/supabase.js';
import { useSession } from '../lib/session.jsx';
import { Mark } from './Bits.jsx';

const DEMO = import.meta.env.VITE_DEMO_PASSWORD;

export default function SignIn() {
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);

  const open = async (who, secret) => {
    setBusy(true); setProblem(null);
    const wrong = await signIn(who, secret);
    if (wrong) { setProblem(wrong); setBusy(false); }
  };

  return (
    <main className="split">
      <div className="half">
        <div className="brand"><Mark />WorkRadar</div>
        <h1 className="title" style={{ marginTop: 36 }}>Sign in</h1>
        {!db ? <p className="wrong" role="alert">WorkRadar is not connected to its database. Add the two Supabase settings and build it again.</p> : (
          <>
            <form onSubmit={(e) => { e.preventDefault(); open(email.trim(), password); }}>
              <label className="field">Email<input className="input" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
              <label className="field">Password<input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
              {problem && <p className="wrong" role="alert">{problem}</p>}
              <button type="submit" className="btn btn-main wide" disabled={busy}>{busy ? 'Signing in' : 'Sign in'}</button>
            </form>
            {DEMO && (
              <>
                <h2 className="h3">Or open the demo</h2>
                <div className="stack">
                  <button type="button" className="btn" disabled={busy} onClick={() => open('ananya@workradar.test', DEMO)}>As Ananya, manager</button>
                  <button type="button" className="btn" disabled={busy} onClick={() => open('rohan@workradar.test', DEMO)}>As Rohan, team member</button>
                </div>
              </>
            )}
          </>
        )}
        <p className="s" style={{ marginTop: 16 }}>The team, customers and messages are made up.</p>
      </div>
      <div className="half half-red">
        <p className="h1 slogan">Know what needs you, and who is stuck</p>
        <p className="para">One list for each person, built from Slack, Jira, GitHub and email. One clear view for their manager.</p>
      </div>
    </main>
  );
}
