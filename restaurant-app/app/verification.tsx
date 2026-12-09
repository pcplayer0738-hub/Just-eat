import { Text, View } from 'react-native';
import { Button, Muted, Screen, useTheme } from '@justeat/shared';
import { supabase } from '../lib/supabase';
import { useContext } from 'react';
import { RestaurantContext } from '../lib/useRestaurant';

export default function Verification() {
  const t = useTheme(); const r = useContext(RestaurantContext); const rejected = r?.verification_status === 'rejected';
  return <Screen><View style={{ flex: 1, padding: 24, justifyContent: 'center', alignItems: 'center' }}>
    <Text style={{ fontSize: 60 }}>{rejected ? '❌' : '⏳'}</Text>
    <Text style={{ color: t.text, fontSize: 22, fontWeight: '800', marginVertical: 8 }}>{rejected ? 'Verification rejected' : 'Verification in progress'}</Text>
    <Muted style={{ textAlign: 'center', marginBottom: 16 }}>{rejected ? 'Please contact support to fix your restaurant details.' : `${r?.name ?? 'Your restaurant'} is being reviewed. This screen updates automatically when you are approved.`}</Muted>
    <Button title="Sign out" variant="soft" onPress={() => supabase.auth.signOut()} /></View></Screen>;
}
