import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { router } from 'expo-router';

import { api, setUnauthorizedHandler } from './api';
import { clearLocalGuideProgress } from './guide-progress';
import { clearSession, loadSession, saveSession, updateSessionUser, type User } from './session';

type LoginResponse = {
  user?: User;
  sessionToken?: string;
  sessionExpiresAt?: string;
};

type AuthContextValue = {
  // false until the stored session has been read at launch
  ready: boolean;
  user: User | null;
  signIn: (email: string, code: string) => Promise<void>;
  // serverEnded: the session is already gone on the server (e.g. the
  // account was just deleted), so only this device is cleared.
  signOut: (options?: { serverEnded?: boolean }) => Promise<void>;
  updateUser: (updated: Partial<User>) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    let mounted = true;
    loadSession().then((session) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      setReady(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // A 401 on any signed-in request means the session is gone server-side.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      void clearSession();
      setUser(null);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const signIn = useCallback(async (email: string, code: string) => {
    const data = (await api.verifyLoginToken({ email, token: code })) as LoginResponse;

    if (!data?.user) {
      throw new Error('Login succeeded, but no user information was returned.');
    }

    await saveSession(data.sessionToken ?? null, data.user, data.sessionExpiresAt);
    setUser(data.user);
  }, []);

  const signOut = useCallback(async ({ serverEnded = false }: { serverEnded?: boolean } = {}) => {
    if (!serverEnded) {
      try {
        await api.logout();
      } catch {
        // Signed out on this device regardless.
      }
    }
    await Promise.all([clearSession(), clearLocalGuideProgress()]);
    // Leave the signed-in area first (to Landing, as the web does), then
    // lock it — locking first makes the router rebuild history mid-way.
    router.dismissTo({ pathname: '/', params: { from: 'signout' } });
    setTimeout(() => setUser(null), 0);
  }, []);

  const updateUser = useCallback(async (updated: Partial<User>) => {
    await updateSessionUser(updated);
    setUser((prev) => (prev ? { ...prev, ...updated } : prev));
  }, []);

  const value = useMemo(
    () => ({ ready, user, signIn, signOut, updateUser }),
    [ready, user, signIn, signOut, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
