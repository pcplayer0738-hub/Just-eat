import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Button, Verification, brand, useSession, useTheme } from '@justeat/shared';
import { supabase } from '../lib/supabase';

export default function Root() {
  const t = useTheme(); const { session, role, loading } = useSession(supabase); const seg = useSegments(); const router = useRouter();
  const [ver, setVer] = useState<Verification | undefined>(undefined);
  const partner = session && role === 'delivery_partner';
  useEffect(() => {
    if (!partner) { setVer(undefined); return; }
    const load = () => supabase.from('delivery_partners').select('verification_status').eq('id', session!.user.id).single().then(({ data }) => setVer((data?.verification_status as Verification) ?? 'pending'));
    load();
    const ch = supabase.channel('my-partner').on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'delivery_partners', filter: `id=eq.${session!.user.id}` }, load).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [partner, session]);
  useEffect(() => {
    if (loading) return; const top = seg[0] as string | undefined;
    if (!session) { if (top !== '(auth)') router.replace('/(auth)/login'); return; }
    if (!partner || ver === undefined) return;
    if (ver !== 'approved') { if (top !== 'verification') router.replace('/verification'); }
    else if (!top || ['(auth)', 'verification'].includes(top)) router.replace('/(tabs)');
  }, [session, partner, ver, loading, seg, router]);
  if (loading || (partner && ver === undefined)) return <View style={{ flex: 1, backgroundColor: brand.dark, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 40 }}>🛵</Text><Text style={{ color: '#fff', fontSize: 24, fontWeight: '800', marginVertical: 8 }}>{brand.name} · Delivery</Text><ActivityIndicator color={brand.accent} /></View>;
  if (session && !partner) return <View style={{ flex: 1, backgroundColor: t.bg, justifyContent: 'center', padding: 24 }}><Text style={{ color: t.text, fontSize: 18, textAlign: 'center', marginBottom: 16 }}>This is a {String(role).replace('_', ' ')} account. Use the matching Just Eat ¹⁸ app.</Text><Button title="Sign out" onPress={() => supabase.auth.signOut()} /></View>;
  return <><StatusBar style="auto" /><Stack screenOptions={{ headerShown: false }} /></>;
}
