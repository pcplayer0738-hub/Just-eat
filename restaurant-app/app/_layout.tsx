import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Button, Restaurant, brand, useSession, useTheme } from '@justeat/shared';
import { supabase } from '../lib/supabase';
import { RestaurantContext } from '../lib/useRestaurant';

export default function Root() {
  const t = useTheme(); const { session, role, loading } = useSession(supabase); const seg = useSegments(); const router = useRouter();
  const [rest, setRest] = useState<Restaurant | null | undefined>(undefined);
  const owner = session && role === 'restaurant_owner';
  useEffect(() => {
    if (!owner) { setRest(undefined); return; }
    const load = () => supabase.from('restaurants').select('*').eq('owner_id', session!.user.id).maybeSingle().then(({ data }) => setRest(data as Restaurant | null));
    load();
    const ch = supabase.channel('my-restaurant').on('postgres_changes', { event: '*', schema: 'public', table: 'restaurants', filter: `owner_id=eq.${session!.user.id}` }, load).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [owner, session]);
  useEffect(() => {
    if (loading) return; const top = seg[0] as string;
    if (!session) { if (top !== '(auth)') router.replace('/(auth)/login'); return; }
    if (!owner || rest === undefined) return;
    if (rest === null) { if (top !== 'onboarding') router.replace('/onboarding'); }
    else if (rest.verification_status !== 'approved') { if (top !== 'verification') router.replace('/verification'); }
    else if (['(auth)', 'onboarding', 'verification', undefined].includes(top)) router.replace('/(tabs)');
  }, [session, owner, rest, loading, seg, router]);
  const splash = loading || (owner && rest === undefined);
  if (splash) return <View style={{ flex: 1, backgroundColor: brand.dark, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 40 }}>🔥</Text><Text style={{ color: '#fff', fontSize: 24, fontWeight: '800', marginVertical: 8 }}>{brand.name} · Restaurant</Text><ActivityIndicator color={brand.accent} /></View>;
  if (session && !owner) return <View style={{ flex: 1, backgroundColor: t.bg, justifyContent: 'center', padding: 24 }}><Text style={{ color: t.text, fontSize: 18, textAlign: 'center', marginBottom: 16 }}>This is a {String(role).replace('_', ' ')} account. Use the matching Just Eat ¹⁸ app, or sign up here with a different email.</Text><Button title="Sign out" onPress={() => supabase.auth.signOut()} /></View>;
  return <RestaurantContext.Provider value={rest ?? null}><StatusBar style="auto" /><Stack screenOptions={{ headerShown: false }} /></RestaurantContext.Provider>;
}
