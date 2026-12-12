import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { api, setApiToken } from './api';
import type { User } from './types';

const KEY = 'fraudaware.token';

const store = {
  get: () => (Platform.OS === 'web' ? Promise.resolve(globalThis.localStorage?.getItem(KEY) ?? null) : SecureStore.getItemAsync(KEY)),
  set: (v: string) => (Platform.OS === 'web' ? Promise.resolve(globalThis.localStorage?.setItem(KEY, v)) : SecureStore.setItemAsync(KEY, v)),
  clear: () => (Platform.OS === 'web' ? Promise.resolve(globalThis.localStorage?.removeItem(KEY)) : SecureStore.deleteItemAsync(KEY)),
};

type AuthState = {
  user: User | null;
  ready: boolean;
  signIn: (token: string, user: User) => Promise<void>;
  signOut: () => Promise<void>;
  /** Returns true when signed in; otherwise opens the sign-in screen. */
  requireAuth: () => boolean;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const token = await store.get();
        if (token) {
          setApiToken(token);
          const { user } = await api.me();
          setUser(user);
        }
      } catch (e: any) {
        if (e?.status === 401) {
          setApiToken(null);
          await store.clear();
        }
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const signIn = useCallback(async (token: string, u: User) => {
    setApiToken(token);
    await store.set(token);
    setUser(u);
  }, []);

  const signOut = useCallback(async () => {
    setApiToken(null);
    await store.clear();
    setUser(null);
  }, []);

  const requireAuth = useCallback(() => {
    if (user) return true;
    router.push('/login');
    return false;
  }, [user]);

  const value = useMemo(() => ({ user, ready, signIn, signOut, requireAuth }), [user, ready, signIn, signOut, requireAuth]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
