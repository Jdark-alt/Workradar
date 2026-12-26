// Who is signed in, their row in people, sign-in and sign-out.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { db } from './supabase.js';

const Session = createContext(null);
export const useSession = () => useContext(Session);

export function signInProblem(error) {
  if (error.code === 'invalid_credentials') return 'That email or password is not right.';
  if (error.status === 429) return 'Too many tries. Wait a minute, then try again.';
  return 'We could not sign you in. Check your connection and try again.';
}

export function SessionProvider({ children }) {
  const [userId, setUserId] = useState(db ? undefined : null); // undefined while we look for a saved sign-in
  const [found, setFound] = useState(null); // { userId, me } or { userId, problem }
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (!db) return;
    const { data } = db.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!userId) return;
    let stop = false;
    db.from('people').select('*').eq('auth_id', userId).maybeSingle().then(({ data, error }) => {
      if (!stop) setFound(data ? { userId, me: data } : { userId, problem: error ? 'load' : 'team' });
    });
    return () => { stop = true; };
  }, [userId, tries]);

  const signIn = useCallback(async (email, password) => {
    const { error } = await db.auth.signInWithPassword({ email, password });
    return error ? signInProblem(error) : null;
  }, []);
  // Only this browser. Other people may be using the same demo account.
  const signOut = useCallback(async () => {
    history.replaceState(null, '', window.location.pathname + window.location.search);
    await db.auth.signOut({ scope: 'local' });
  }, []);
  const retry = useCallback(() => { setFound(null); setTries((n) => n + 1); }, []);

  const value = useMemo(() => {
    const mine = found?.userId === userId ? found : null;
    const status = userId === undefined ? 'loading' : userId === null ? 'out' : mine?.me ? 'in' : mine?.problem ? 'problem' : 'loading';
    return { status, me: mine?.me ?? null, problem: mine?.problem ?? null, signIn, signOut, retry };
  }, [userId, found, signIn, signOut, retry]);
  return <Session.Provider value={value}>{children}</Session.Provider>;
}
