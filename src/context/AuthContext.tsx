import { createContext, useContext, useEffect, useState, useCallback, useRef, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { Profile } from '@/lib/types';
import { ensureProfile, fetchProfile } from '@/lib/api';

interface AuthState {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  profileLoading: boolean;
  profileError: string | null;
  passwordRecovery: boolean;
  clearPasswordRecovery: () => void;
  refreshProfile: () => Promise<void>;
  createMissingProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

function hasRecoveryParamInUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const hashRaw = window.location.hash.replace(/^#/, '');
  if (hashRaw && !hashRaw.startsWith('/')) {
    const hashParams = new URLSearchParams(hashRaw);
    if (hashParams.get('type') === 'recovery' && !hashParams.get('error')) return true;
  }
  const searchParams = new URLSearchParams(window.location.search);
  return searchParams.get('type') === 'recovery' && !searchParams.get('error');
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordRecovery, setPasswordRecovery] = useState<boolean>(hasRecoveryParamInUrl);
  const currentUserIdRef = useRef<string | null>(null);
  const profileReqRef = useRef(0);

  const loadProfileForUser = useCallback(async (targetUser: User | null) => {
    if (!targetUser || !isSupabaseConfigured) {
      setProfile(null);
      setProfileError(null);
      setProfileLoading(false);
      return;
    }
    const reqId = ++profileReqRef.current;
    setProfileLoading(true);
    setProfileError(null);
    try {
      const p = await fetchProfile(targetUser.id);
      if (reqId !== profileReqRef.current) return;
      setProfile(p);
    } catch (e) {
      console.error('profile fetch error', e);
      if (reqId !== profileReqRef.current) return;
      const msg = e instanceof Error ? e.message : 'Unable to load your profile right now.';
      setProfileError(msg);
    } finally {
      if (reqId === profileReqRef.current) {
        setProfileLoading(false);
      }
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    await loadProfileForUser(user);
  }, [loadProfileForUser, user]);

  const createMissingProfile = useCallback(async () => {
    if (!user || !isSupabaseConfigured) return;
    const reqId = ++profileReqRef.current;
    setProfileLoading(true);
    setProfileError(null);
    try {
      const fullName = typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : '';
      const p = await ensureProfile(user.id, fullName);
      if (reqId !== profileReqRef.current) return;
      setProfile(p);
    } catch (e) {
      console.error('create missing profile error', e);
      if (reqId !== profileReqRef.current) return;
      const msg = e instanceof Error ? e.message : 'Unable to set up your profile right now.';
      setProfileError(msg);
    } finally {
      if (reqId === profileReqRef.current) {
        setProfileLoading(false);
      }
    }
  }, [user]);

  const clearPasswordRecovery = useCallback(() => {
    setPasswordRecovery(false);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let mounted = true;

    const applySession = (sess: Session | null) => {
      const nextUser = sess?.user ?? null;
      const nextUserId = nextUser?.id ?? null;
      if (nextUserId !== currentUserIdRef.current) {
        currentUserIdRef.current = nextUserId;
        setProfile(null);
        setProfileError(null);
        setProfileLoading(Boolean(nextUser));
      } else if (!nextUser) {
        setProfile(null);
        setProfileError(null);
        setProfileLoading(false);
      }
      setSession(sess);
      setUser(nextUser);
    };

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) console.error('getSession error', error);
      if (data.session && hasRecoveryParamInUrl()) {
        setPasswordRecovery(true);
      }
      applySession(data.session);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, sess) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecovery(true);
      } else if (event === 'SIGNED_OUT') {
        setPasswordRecovery(false);
      }
      applySession(sess);
      setLoading(false);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (user) {
      loadProfileForUser(user);
    }
  }, [user, loadProfileForUser]);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    currentUserIdRef.current = null;
    profileReqRef.current++;
    setPasswordRecovery(false);
    setProfile(null);
    setProfileError(null);
    setProfileLoading(false);
    setUser(null);
    setSession(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        loading,
        profileLoading,
        profileError,
        passwordRecovery,
        clearPasswordRecovery,
        refreshProfile,
        createMissingProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
