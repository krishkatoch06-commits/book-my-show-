import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import { User } from '../types.ts';

interface AuthContextValue {
  user: User | null;
  authLoading: boolean;
  signInWithGoogle: () => Promise<User>;
  loginWithEmail: (email: string, password: string) => Promise<User>;
  registerWithEmail: (payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    city?: string;
  }) => Promise<User>;
  loginAsAdmin: (email: string, password: string) => Promise<User>;
  claimFirstAdmin: (name: string, email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  apiFetch: (input: string, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  // Strictly hold token in memory only (never in localStorage or sessionStorage)
  const memoryTokenRef = useRef<string | null>(null);

  const getActiveToken = useCallback(async (): Promise<string | null> => {
    if (memoryTokenRef.current?.startsWith('cb.')) {
      return memoryTokenRef.current;
    }
    if (auth.currentUser) {
      const freshToken = await auth.currentUser.getIdToken();
      memoryTokenRef.current = freshToken;
      return freshToken;
    }
    return memoryTokenRef.current;
  }, []);

  const apiFetch = useCallback(
    async (input: string, init: RequestInit = {}): Promise<Response> => {
      const token = await getActiveToken();
      const headers = new Headers(init.headers || {});
      if (token && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      if (init.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      return fetch(input, { ...init, headers });
    },
    [getActiveToken]
  );

  const syncFirebaseUser = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const idToken = await auth.currentUser.getIdToken();
      memoryTokenRef.current = idToken;
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      }
    } catch (err) {
      console.error('Failed to sync Firebase user:', err);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        await syncFirebaseUser();
      } else if (!memoryTokenRef.current?.startsWith('cb.')) {
        memoryTokenRef.current = null;
        setUser(null);
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, [syncFirebaseUser]);

  const signInWithGoogle = useCallback(async (): Promise<User> => {
    const result = await signInWithPopup(auth, googleAuthProvider);
    const idToken = await result.user.getIdToken();
    memoryTokenRef.current = idToken;
    const res = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Google sign-in failed.');
    }
    setUser(data.user);
    return data.user;
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string): Promise<User> => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Invalid credentials.');
    }
    memoryTokenRef.current = data.token;
    setUser(data.user);
    return data.user;
  }, []);

  const registerWithEmail = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      phone?: string;
      city?: string;
    }): Promise<User> => {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Registration failed.');
      }
      memoryTokenRef.current = data.token;
      setUser(data.user);
      return data.user;
    },
    []
  );

  const loginAsAdmin = useCallback(async (email: string, password: string): Promise<User> => {
    const res = await fetch('/api/auth/admin-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Admin sign-in failed.');
    }
    memoryTokenRef.current = data.token;
    setUser(data.user);
    return data.user;
  }, []);

  const claimFirstAdmin = useCallback(
    async (name: string, email: string, password: string): Promise<User> => {
      const res = await fetch('/api/auth/admin-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Admin setup failed.');
      }
      memoryTokenRef.current = data.token;
      setUser(data.user);
      return data.user;
    },
    []
  );

  const logout = useCallback(async () => {
    memoryTokenRef.current = null;
    setUser(null);
    if (auth.currentUser) {
      await firebaseSignOut(auth);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const res = await apiFetch('/api/auth/me');
    if (res.ok) {
      const data = await res.json();
      setUser(data.user);
    }
  }, [apiFetch]);

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        signInWithGoogle,
        loginWithEmail,
        registerWithEmail,
        loginAsAdmin,
        claimFirstAdmin,
        logout,
        refreshProfile,
        apiFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
