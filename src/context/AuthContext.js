import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import {
  ApiError,
  deleteAccount as deleteAccountRequest,
  getMe,
  loginUser,
  logoutUser,
  registerUser,
} from '../services/api';
import { clearAuthToken, loadAuthToken, saveAuthToken } from '../services/storage';

const AuthContext = createContext(null);

/**
 * Autenticazione con username + password.
 * Il token viene salvato in AsyncStorage; le credenziali restano nel DB SQL.
 */
export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [bootError, setBootError] = useState(null);

  useEffect(() => {
    let mounted = true;

    async function hydrate() {
      try {
        const savedToken = await loadAuthToken();
        if (!savedToken) {
          if (mounted) {
            setIsLoading(false);
          }
          return;
        }

        const me = await getMe(savedToken);
        if (mounted) {
          setToken(savedToken);
          setUser(me.user);
          setStats(me.stats);
        }
      } catch (error) {
        if (mounted) {
          setBootError(error instanceof ApiError ? error.message : 'Impossibile verificare la sessione.');
          if (error instanceof ApiError && error.status === 401) {
            await clearAuthToken();
          }
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  const applyAuth = useCallback(async (payload) => {
    await saveAuthToken(payload.token);
    setToken(payload.token);
    setUser(payload.user);
    setStats(payload.stats ?? null);
    setBootError(null);
  }, []);

  const login = useCallback(
    async (username, password) => {
      const payload = await loginUser(username, password);
      await applyAuth(payload);
      return payload.user;
    },
    [applyAuth]
  );

  const register = useCallback(
    async (username, password) => {
      const payload = await registerUser(username, password);
      await applyAuth(payload);
      return payload.user;
    },
    [applyAuth]
  );

  const logout = useCallback(async () => {
    const currentToken = token;
    setToken(null);
    setUser(null);
    setStats(null);
    await clearAuthToken();
    if (currentToken) {
      logoutUser(currentToken).catch(() => {
        // Il logout locale resta valido anche se il server non risponde.
      });
    }
  }, [token]);

  const refreshStats = useCallback(async () => {
    if (!token) {
      return null;
    }
    const me = await getMe(token);
    setUser(me.user);
    setStats(me.stats);
    return me.stats;
  }, [token]);

  const setStatsFromServer = useCallback((nextStats) => {
    if (nextStats) {
      setStats(nextStats);
    }
  }, []);

  const deleteAccount = useCallback(async () => {
    if (token) {
      await deleteAccountRequest(token);
    }
    setToken(null);
    setUser(null);
    setStats(null);
    await clearAuthToken();
  }, [token]);

  const value = useMemo(
    () => ({
      token,
      user,
      stats,
      isAuthenticated: Boolean(token && user),
      isLoading,
      bootError,
      login,
      register,
      logout,
      refreshStats,
      setStatsFromServer,
      deleteAccount,
    }),
    [
      token,
      user,
      stats,
      isLoading,
      bootError,
      login,
      register,
      logout,
      refreshStats,
      setStatsFromServer,
      deleteAccount,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth deve essere usato dentro <AuthProvider>.');
  }

  return context;
}
