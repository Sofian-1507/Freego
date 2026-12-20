import { createContext, useContext, useEffect, useState } from 'react';
import api, { TOKEN_KEY, getErrorMessage } from '../services/api';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const showToast = useToast();
  const [user, setUser] = useState(null);
  // Only "loading" if there is a token to check
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  // On startup the token survives a page refresh, but the user object doesn't: fetch it
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    api
      .get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch((error) => showToast(getErrorMessage(error), 'error')) // e.g. the API is down
      .finally(() => setLoading(false));
  }, [showToast]);

  // api.js fires this when the token is rejected
  useEffect(() => {
    const handleExpired = () => setUser(null);
    window.addEventListener('auth:expired', handleExpired);
    return () => window.removeEventListener('auth:expired', handleExpired);
  }, []);

  // Login and register answer the same way: { token, user }
  const startSession = async (path, body) => {
    const res = await api.post(path, body);
    localStorage.setItem(TOKEN_KEY, res.data.token);
    setUser(res.data.user);
  };

  const login = (email, password) => startSession('/auth/login', { email, password });
  const register = (name, email, password) =>
    startSession('/auth/register', { name, email, password });

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
