import type { Session, User } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getMe } from '@/lib/api';
import { DATA_CHANGED_EVENT } from '@/lib/data-events';
import { supabase } from '@/lib/supabase';
import type { Player } from '@/types/api';

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  player: Player | null;
  email: string | null;
  authLoading: boolean;
  meLoading: boolean;
  meError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshMe: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [player, setPlayer] = useState<Player | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [meLoading, setMeLoading] = useState(false);
  const [meError, setMeError] = useState<string | null>(null);

  const refreshMe = useCallback(async () => {
    if (!supabase) {
      setMeLoading(false);
      return;
    }

    setMeLoading(true);
    setMeError(null);
    try {
      const me = await getMe();
      setEmail(me.email);
      setPlayer(me.player);
    } catch (error) {
      setPlayer(null);
      setMeError(error instanceof Error ? error.message : 'Falha ao carregar o perfil');
    } finally {
      setMeLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data.session);
        setAuthLoading(false);
      }
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthLoading(false);
      if (!nextSession) {
        setPlayer(null);
        setEmail(null);
      }
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session) {
      return;
    }
    void refreshMe();
  }, [session, refreshMe]);

  // Perfil editado (Meu Perfil) revalida o jogador vinculado.
  useEffect(() => {
    if (!session) {
      return;
    }
    const handleChange = () => void refreshMe();
    window.addEventListener(DATA_CHANGED_EVENT, handleChange);
    return () => window.removeEventListener(DATA_CHANGED_EVENT, handleChange);
  }, [session, refreshMe]);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) {
      throw new Error('Supabase não configurado (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)');
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) {
      throw new Error(error.message);
    }
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) {
      return;
    }
    await supabase.auth.signOut();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      player,
      email: email ?? session?.user?.email ?? null,
      authLoading,
      meLoading,
      meError,
      signInWithGoogle,
      signOut,
      refreshMe,
    }),
    [session, player, email, authLoading, meLoading, meError, signInWithGoogle, signOut, refreshMe],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return context;
}
