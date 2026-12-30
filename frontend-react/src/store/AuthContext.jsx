import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, clearToken, readToken, saveToken, SIGNED_OUT } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore the session from a saved token on first load.
  useEffect(() => {
    if (!readToken()) {
      setLoading(false);
      return;
    }
    api('/auth/me')
      .then(setUser)
      .catch(() => clearToken())
      .finally(() => setLoading(false));
  }, []);

  // If any request comes back 401 the token is no longer good; end the session here
  // rather than leaving a signed-in shell that fails every action.
  useEffect(() => {
    const onSignedOut = () => setUser(null);
    window.addEventListener(SIGNED_OUT, onSignedOut);
    return () => window.removeEventListener(SIGNED_OUT, onSignedOut);
  }, []);

  const accept = useCallback((res) => {
    saveToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const login = useCallback(
    async (email, password) =>
      accept(await api('/auth/login', { method: 'POST', body: { email, password }, auth: false })),
    [accept]
  );

  const register = useCallback(
    async (form) => accept(await api('/auth/register', { method: 'POST', body: form, auth: false })),
    [accept]
  );

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, isAdmin: user?.role === 'ADMIN', login, register, logout, setUser }),
    [user, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
