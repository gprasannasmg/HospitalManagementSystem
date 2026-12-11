import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem('token'));

  useEffect(() => {
    const out = () => setToken(null);               // fired by api.js on any 401
    window.addEventListener('auth:logout', out);
    return () => window.removeEventListener('auth:logout', out);
  }, []);

  const login = async (username, password) => {
    const r = await api.post('/auth/login', { username, password });
    localStorage.setItem('token', r.token);
    setToken(r.token);
  };
  const logout = () => { localStorage.removeItem('token'); setToken(null); };

  return <Ctx.Provider value={{ token, login, logout }}>{children}</Ctx.Provider>;
}
