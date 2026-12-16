import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured } from '../config/env';
import { supabase } from '../services/supabase/client';
import { fetchUserProfile, signOut as supabaseSignOut } from '../services/supabase/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const loadProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null);
      return null;
    }
    try {
      const p = await fetchUserProfile(userId);
      setProfile(p);
      setAuthError(null);
      return p;
    } catch (err) {
      setAuthError(err.message);
      setProfile(null);
      return null;
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let active = true;

    async function initSession() {
      const { data, error } = await supabase.auth.getSession();
      if (!active) return;

      if (error || !data?.session) {
        setSession(null);
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      let currentSession = data.session;
      // Verify the cached session against Supabase Auth server (prevents stale/expired JWTs)
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (!active) return;

      if (userError || !userData?.user) {
        const { data: refreshed, error: refreshError } = await supabase.auth.refreshSession();
        if (!active) return;
        if (refreshError || !refreshed?.session?.user) {
          console.warn('[AuthContext] Stale session cleared:', userError?.message || refreshError?.message);
          setSession(null);
          setUser(null);
          setProfile(null);
          setLoading(false);
          return;
        }
        currentSession = refreshed.session;
      }

      setSession(currentSession);
      setUser(userData?.user ?? currentSession.user);
      await loadProfile((userData?.user ?? currentSession.user).id);
      if (active) setLoading(false);
    }

    initSession();

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!active) return;
      setSession(newSession);
      setUser(newSession?.user ?? null);
      if (newSession?.user?.id) {
        await loadProfile(newSession.user.id);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, [loadProfile]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabaseSignOut();
    setSession(null);
    setUser(null);
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user?.id) {
      return loadProfile(user.id);
    }
    return null;
  }, [user, loadProfile]);

  const role = profile?.role || null;

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        role,
        loading,
        authError,
        isAuthenticated: Boolean(user && profile),
        isConfigured: isSupabaseConfigured,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
