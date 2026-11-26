import { createContext, useContext, useState, useCallback } from 'react';
import { api } from './api';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    try { return JSON.parse(localStorage.getItem('session')) || null; } catch { return null; }
  });

  const persist = (s) => { setSession(s); s ? localStorage.setItem('session', JSON.stringify(s)) : localStorage.removeItem('session'); };

  const authenticate = useCallback(async (mode, body) => {
    const data = await api(`/auth/${mode}`, { method: 'POST', body });
    persist({ token: data.token, user: data.user });
  }, []);

  const logout = useCallback(() => persist(null), []);
  const call = useCallback(
    async (path, opts = {}) => {
      try { return await api(path, { ...opts, token: session?.token }); }
      catch (e) { if (e.status === 401) logout(); throw e; }
    },
    [session, logout]
  );

  return <Ctx.Provider value={{ user: session?.user, token: session?.token, authenticate, logout, call }}>{children}</Ctx.Provider>;
}
