import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { TOKEN_KEY } from '../api/client.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    api
      .get('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  const startSession = ({ token, user: loggedIn }) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(loggedIn);
    return loggedIn;
  };

  const login = useCallback(async (email, password) => startSession((await api.post('/auth/login', { email, password })).data), []);
  const adminLogin = useCallback(async (email, password) => startSession((await api.post('/auth/admin/login', { email, password })).data), []);
  const sendOtp = useCallback(async (email) => (await api.post('/auth/send-otp', { email })).data, []);
  const register = useCallback(async (form) => startSession((await api.post('/auth/register', form)).data), []);
  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  return <AuthContext.Provider value={{ user, setUser, loading, login, adminLogin, sendOtp, register, logout }}>{children}</AuthContext.Provider>;
}
