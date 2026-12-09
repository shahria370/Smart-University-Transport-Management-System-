import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/client.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem('sutms_token'));

  useEffect(() => {
    if (!localStorage.getItem('sutms_token')) return;
    api.get('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch(() => localStorage.removeItem('sutms_token'))
      .finally(() => setLoading(false));
  }, []);

  const finish = ({ token, user: u }) => {
    localStorage.setItem('sutms_token', token);
    setUser(u);
    return u;
  };
  const login = useCallback(async (email, password) => finish((await api.post('/auth/login', { email, password })).data), []);
  const register = useCallback(async (form) => finish((await api.post('/auth/register', form)).data), []);
  const logout = useCallback(() => {
    localStorage.removeItem('sutms_token');
    setUser(null);
  }, []);

  return <AuthContext.Provider value={{ user, setUser, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}
