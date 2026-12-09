import { useState } from 'react';
import { Alert, ScrollView, TextInput } from 'react-native';
import * as Location from 'expo-location';
import { Button, H1, Muted, Screen, errMsg, isIfsc, isUpi, useTheme } from '@justeat/shared';
import { supabase } from '../lib/supabase';

export default function Onboarding() {
  const t = useTheme(); const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ name: '', cuisine: '', address: '', upi: '', holder: '', acc: '', ifsc: '', bank: '' });
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const input = { backgroundColor: t.card, color: t.text, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: t.border } as const;
  async function submit() {
    setBusy(true);
    try {
      if (f.name.trim().length < 2 || f.address.trim().length < 8) throw new Error('Enter the restaurant name and full address');
      if (!f.upi && !f.acc) throw new Error('Add a UPI ID or a bank account for payouts');
      if (f.upi && !isUpi(f.upi)) throw new Error('UPI ID looks wrong (example: name@bank)');
      if (f.acc && (!/^\d{9,18}$/.test(f.acc) || !isIfsc(f.ifsc) || f.holder.trim().length < 2)) throw new Error('Check account holder, account number and IFSC');
      const perm = await Location.requestForegroundPermissionsAsync(); if (!perm.granted) throw new Error('Location permission is needed to place your restaurant on the map');
      const pos = await Location.getCurrentPositionAsync({});
      const { error } = await supabase.rpc('register_restaurant', { p_name: f.name.trim(), p_cuisine: f.cuisine.trim() || null, p_address: f.address.trim(), p_lat: pos.coords.latitude, p_lng: pos.coords.longitude, p_description: null });
      if (error) throw error;
      const { data: u } = await supabase.auth.getUser();
      const { error: pe } = await supabase.from('payout_accounts').upsert({ user_id: u.user!.id, upi_id: f.upi.trim() || null, account_holder: f.holder.trim() || null, account_number: f.acc.trim() || null, ifsc: f.acc ? f.ifsc.trim().toUpperCase() : null, bank_name: f.bank.trim() || null });
      if (pe) throw pe; // the root layout now sends you to the verification screen
    } catch (e) { Alert.alert('Could not register', errMsg(e)); } finally { setBusy(false); }
  }
  return <Screen><ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
    <H1>Restaurant details</H1><Muted style={{ marginBottom: 12 }}>Stand inside your restaurant when you submit. We use your current location as the pickup point.</Muted>
    <TextInput style={input} placeholder="Restaurant name" placeholderTextColor={t.muted} value={f.name} onChangeText={set('name')} />
    <TextInput style={input} placeholder="Cuisine (Burgers, Pizza...)" placeholderTextColor={t.muted} value={f.cuisine} onChangeText={set('cuisine')} />
    <TextInput style={input} placeholder="Full address" multiline placeholderTextColor={t.muted} value={f.address} onChangeText={set('address')} />
    <H1>Payout details</H1><Muted style={{ marginBottom: 8 }}>Stored privately. Only you can read them.</Muted>
    <TextInput style={input} placeholder="UPI ID (name@bank)" autoCapitalize="none" placeholderTextColor={t.muted} value={f.upi} onChangeText={set('upi')} />
    <TextInput style={input} placeholder="Account holder name" placeholderTextColor={t.muted} value={f.holder} onChangeText={set('holder')} />
    <TextInput style={input} placeholder="Bank account number" keyboardType="number-pad" placeholderTextColor={t.muted} value={f.acc} onChangeText={set('acc')} />
    <TextInput style={input} placeholder="IFSC" autoCapitalize="characters" placeholderTextColor={t.muted} value={f.ifsc} onChangeText={set('ifsc')} />
    <TextInput style={input} placeholder="Bank name" placeholderTextColor={t.muted} value={f.bank} onChangeText={set('bank')} />
    <Button title="Submit for verification" onPress={submit} loading={busy} />
    <Button title="Sign out" variant="soft" onPress={() => supabase.auth.signOut()} />
  </ScrollView></Screen>;
}
