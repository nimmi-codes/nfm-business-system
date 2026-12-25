import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, clearToken, getToken, setToken } from './api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export const isManager = (user) => user.approved && ['owner', 'office_staff'].includes(user.role);
export const homeFor = (user) => (isManager(user) ? '/admin' : '/app');

export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, loading: Boolean(getToken()), error: '' });

  const refresh = useCallback(async () => {
    if (!getToken()) return setState({ user: null, loading: false, error: '' });
    try {
      const { user } = await api('/auth/me');
      setState({ user, loading: false, error: '' });
    } catch (err) {
      if (err.status === 401) {
        clearToken();
        setState({ user: null, loading: false, error: '' });
      } else {
        setState({ user: null, loading: false, error: err.message });
      }
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const signIn = ({ token, user }) => {
    setToken(token);
    setState({ user, loading: false, error: '' });
  };

  const logout = () => {
    clearToken();
    window.location.assign('/');
  };

  return <AuthContext.Provider value={{ ...state, refresh, signIn, logout }}>{children}</AuthContext.Provider>;
}
