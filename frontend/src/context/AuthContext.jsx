import { useCallback, useEffect, useRef, useState } from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import authService from '../api/authService';
import { auth, googleProvider } from '../config/firebase';
import {
  getApiErrorMessage,
  TOKEN_STORAGE_KEY,
  UNAUTHORIZED_EVENT,
  USER_STORAGE_KEY,
} from '../api/axiosClient';
import { AuthContext } from './contextHooks';

const FOCUS_SYNC_COOLDOWN_MS = 3000;
const GUEST_MODE_STORAGE_KEY = 'foodshare_guest_mode';

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState(() => readStoredUser());
  const [isGuest, setIsGuest] = useState(
    () => localStorage.getItem(GUEST_MODE_STORAGE_KEY) === 'true'
  );
  const [authLoading, setAuthLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  );
  const [sessionNotice, setSessionNotice] = useState('');
  const lastSyncAtRef = useRef(0);

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    localStorage.removeItem(GUEST_MODE_STORAGE_KEY);
    setToken(nextToken);
    setUser(nextUser);
    setIsGuest(false);
    setSessionNotice('');
  }, []);

  const enterGuestMode = useCallback(() => {
    localStorage.setItem(GUEST_MODE_STORAGE_KEY, 'true');
    setIsGuest(true);
  }, []);

  const exitGuestMode = useCallback(() => {
    localStorage.removeItem(GUEST_MODE_STORAGE_KEY);
    setIsGuest(false);
  }, []);

  const clearSession = useCallback((notice = '') => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
    if (notice) {
      setSessionNotice(notice);
    }
  }, []);

  useEffect(() => {
    const handleUnauthorized = (event) => {
      clearSession(
        event.detail?.message || 'Your session has expired. Please login again.'
      );
    };

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  }, [clearSession]);

  const syncCurrentUser = useCallback(async ({ clearOnError = false } = {}) => {
    if (!token) return null;

    try {
      const data = await authService.getMe();
      if (data?.user) {
        const serialized = JSON.stringify(data.user);
        if (localStorage.getItem(USER_STORAGE_KEY) !== serialized) {
          localStorage.setItem(USER_STORAGE_KEY, serialized);
          setUser(data.user);
        }
        return data.user;
      }
      return null;
    } catch (error) {
      if (clearOnError) {
        clearSession(getApiErrorMessage(error, 'Session expired. Please login again.'));
      }
      return null;
    }
  }, [token, clearSession]);

  useEffect(() => {
    let active = true;

    const verifySession = async () => {
      if (!token) {
        if (active) setAuthLoading(false);
        return;
      }

      lastSyncAtRef.current = Date.now();
      await syncCurrentUser({ clearOnError: true });
      if (active) setAuthLoading(false);
    };

    verifySession();

    return () => {
      active = false;
    };
  }, [token, syncCurrentUser]);

  useEffect(() => {
    if (!token) return undefined;

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastSyncAtRef.current < FOCUS_SYNC_COOLDOWN_MS) return;
      lastSyncAtRef.current = now;
      syncCurrentUser();
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [token, syncCurrentUser]);

  const register = async (payload) => {
    const data = await authService.register(payload);
    if (data?.token && data?.user) {
      persistSession(data.token, data.user);
    }
    return data;
  };

  const login = async (payload) => {
    const data = await authService.login(payload);
    if (data?.token && data?.user) {
      persistSession(data.token, data.user);
    }
    return data;
  };

  const loginWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    const idToken = await result.user.getIdToken();
    const data = await authService.googleAuth(idToken);
    if (data?.token && data?.user) {
      persistSession(data.token, data.user);
    }
    return data;
  };

  const logout = useCallback(() => {
    signOut(auth).catch(() => {});
    clearSession('');
  }, [clearSession]);

  const updateAuthUser = useCallback((updatedUser) => {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedUser));
    setUser(updatedUser);
  }, []);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice('');
  }, []);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: Boolean(token && user),
        isGuest: Boolean(isGuest && !(token && user)),
        enterGuestMode,
        exitGuestMode,
        authLoading,
        sessionNotice,
        clearSessionNotice,
        register,
        login,
        loginWithGoogle,
        logout,
        updateAuthUser,
        refreshUser: syncCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
