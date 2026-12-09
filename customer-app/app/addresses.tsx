import { useState } from 'react';
import { Alert, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { Address, Button, Card, EmptyState, H1, Muted, Screen, errMsg, useLiveQuery, useTheme } from '@justeat/shared';
import { supabase } from '../lib/supabase';

export default function Addresses() {
  const t = useTheme(); const router = useRouter();
  const [f, setF] = useState({ label: 'Home', line1: '', city: '', pincode: '' }); const [busy, setBusy] = useState(false);
  const { data, refresh } = useLiveQuery(supabase, async () => ((await supabase.from('addresses').select('*').order('created_at')).data ?? []) as Address[], [{ table: 'addresses' }]);
  const input = { backgroundColor: t.card, color: t.text, borderRadius: 14, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: t.border } as const;
  async function add() {
    if (f.line1.trim().length < 5 || !f.city.trim()) return Alert.alert('Enter the full address and city');
    setBusy(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (!perm.granted) throw new Error('Location permission is needed so riders can find you');
      const pos = await Location.getCurrentPositionAsync({}); // address is pinned to where you are now
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase.from('addresses').insert({ customer_id: u.user!.id, label: f.label.trim() || 'Home', line1: f.line1.trim(), city: f.city.trim(), pincode: f.pincode.trim() || null, lat: pos.coords.latitude, lng: pos.coords.longitude, is_default: !(data?.length) });
      if (error) throw error; setF({ ...f, line1: '', pincode: '' }); refresh();
    } catch (e) { Alert.alert('Could not save address', errMsg(e)); } finally { setBusy(false); }
  }
  async function makeDefault(a: Address) { await supabase.from('addresses').update({ is_default: false }).neq('id', a.id); await supabase.from('addresses').update({ is_default: true }).eq('id', a.id); refresh(); }
  return <View style={{ flex: 1, backgroundColor: t.bg }}><FlatList contentContainerStyle={{ padding: 16, paddingTop: 56 }} data={data ?? []} keyExtractor={(a) => a.id}
    ListHeaderComponent={<View><Pressable onPress={() => router.back()}><Text style={{ color: t.primary, fontWeight: '700' }}>‹ Back</Text></Pressable><H1>Addresses</H1></View>}
    ListEmptyComponent={<EmptyState icon="📍" title="No saved addresses" />}
    ListFooterComponent={<View style={{ marginTop: 12 }}><Text style={{ color: t.text, fontWeight: '700', marginBottom: 8 }}>Add a new address</Text>
      <TextInput style={input} placeholder="Label (Home, Work)" placeholderTextColor={t.muted} value={f.label} onChangeText={(v) => setF({ ...f, label: v })} />
      <TextInput style={input} placeholder="House, street, area" placeholderTextColor={t.muted} value={f.line1} onChangeText={(v) => setF({ ...f, line1: v })} />
      <TextInput style={input} placeholder="City" placeholderTextColor={t.muted} value={f.city} onChangeText={(v) => setF({ ...f, city: v })} />
      <TextInput style={input} placeholder="Pincode" keyboardType="number-pad" placeholderTextColor={t.muted} value={f.pincode} onChangeText={(v) => setF({ ...f, pincode: v })} />
      <Button title="📍 Save at my current location" onPress={add} loading={busy} /></View>}
    renderItem={({ item: a }) => <Card><Text style={{ color: t.text, fontWeight: '700' }}>{a.label}{a.is_default ? '  · Default' : ''}</Text><Muted>{a.line1}, {a.city} {a.pincode}</Muted>
      <View style={{ flexDirection: 'row', gap: 8 }}>{!a.is_default && <Button title="Make default" variant="soft" onPress={() => makeDefault(a)} />}<Button title="Delete" variant="soft" onPress={async () => { await supabase.from('addresses').delete().eq('id', a.id); refresh(); }} /></View></Card>} /></View>;
}
