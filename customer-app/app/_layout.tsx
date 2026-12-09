import { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Button, brand, useSession, useTheme } from '@justeat/shared';
import { supabase } from '../lib/supabase';

export default function Root() {
  const t = useTheme(); const { session, role, loading } = useSession(supabase);
  const seg = useSegments(); const router = useRouter();
  useEffect(() => {
    if (loading) return;
    const inAuth = seg[0] === '(auth)';
    if (!session && !inAuth) router.replace('/(auth)/login');
    else if (session && inAuth) router.replace('/(tabs)');
  }, [session, loading, seg, router]);
  if (loading) return <View style={{ flex: 1, backgroundColor: brand.dark, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 40 }}>🔥</Text><Text style={{ color: '#fff', fontSize: 26, fontWeight: '800', marginVertical: 8 }}>{brand.name}</Text><ActivityIndicator color={brand.accent} /></View>;
  if (session && role && role !== 'customer') return <View style={{ flex: 1, backgroundColor: t.bg, justifyContent: 'center', padding: 24 }}><Text style={{ color: t.text, fontSize: 18, textAlign: 'center', marginBottom: 16 }}>This account is a {role.replace('_', ' ')} account. Please use the matching Just Eat ¹⁸ app.</Text><Button title="Sign out" onPress={() => supabase.auth.signOut()} /></View>;
  return <><StatusBar style="auto" /><Stack screenOptions={{ headerShown: false }}>
    <Stack.Screen name="cart" options={{ presentation: 'modal' }} />
  </Stack></>;
}
