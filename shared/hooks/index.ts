import { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { Supa } from '../lib/supabase';
import type { UserRole } from '../types';

export function useSession(supabase: Supa) {
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); if (!data.session) setLoading(false); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); if (!s) { setRole(null); setLoading(false); } });
    return () => sub.subscription.unsubscribe();
  }, [supabase]);
  useEffect(() => {
    if (!session) return;
    supabase.from('users').select('role').eq('id', session.user.id).single().then(({ data }) => { setRole((data?.role as UserRole) ?? null); setLoading(false); });
  }, [session, supabase]);
  return { session, role, loading };
}

/** Load data, expose loading/error, and refetch whenever any listed table changes (Supabase Realtime respects RLS). */
export function useLiveQuery<T>(supabase: Supa, load: () => Promise<T>, tables: { table: string; filter?: string }[], deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const loadRef = useRef(load); loadRef.current = load;
  const refresh = useCallback(async () => {
    try { setData(await loadRef.current()); setError(null); } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  }, []);
  useEffect(() => {
    setLoading(true); refresh();
    const ch = supabase.channel('live-' + Math.random().toString(36).slice(2));
    tables.forEach((t) => ch.on('postgres_changes', { event: '*', schema: 'public', table: t.table, ...(t.filter ? { filter: t.filter } : {}) }, () => refresh()));
    ch.subscribe();
    return () => { supabase.removeChannel(ch); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabase, refresh, ...deps]);
  return { data, error, loading, refresh };
}
