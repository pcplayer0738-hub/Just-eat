import { useEffect, useState } from 'react';
import { Alert, Linking, ScrollView, Text, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Card, H1, Muted, Screen, errMsg, isUpi, useTheme } from '@justeat/shared';
import { supabase } from '../../lib/supabase';
import { useRestaurant } from '../../lib/useRestaurant';

export default function Profile() {
  const t = useTheme(); const r = useRestaurant(); const router = useRouter();
  const [f, setF] = useState({ name: r.name, cuisine: r.cuisine ?? '', fee: String(r.delivery_fee), prep: String(r.prep_time_min), min: String(r.min_order) });
  const [p, setP] = useState({ upi: '', acc: '', ifsc: '', holder: '', bank: '' }); const [busy, setBusy] = useState(false);
  useEffect(() => { supabase.from('payout_accounts').select('*').maybeSingle().then(({ data }) => data && setP({ upi: data.upi_id ?? '', acc: data.account_number ?? '', ifsc: data.ifsc ?? '', holder: data.account_holder ?? '', bank: data.bank_name ?? '' })); }, []);
  const input = { backgroundColor: t.card, color: t.text, borderRadius: 14, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: t.border } as const;
  async function save() {
    if (p.upi && !isUpi(p.upi)) return Alert.alert('UPI ID looks wrong');
    setBusy(true);
    const a = await supabase.from('restaurants').update({ name: f.name.trim(), cuisine: f.cuisine.trim(), delivery_fee: Number(f.fee) || 0, prep_time_min: Number(f.prep) || 25, min_order: Number(f.min) || 0 }).eq('id', r.id);
    const { data: u } = await supabase.auth.getUser();
    const b = await supabase.from('payout_accounts').upsert({ user_id: u.user!.id, upi_id: p.upi || null, account_holder: p.holder || null, account_number: p.acc || null, ifsc: p.ifsc.toUpperCase() || null, bank_name: p.bank || null });
    setBusy(false); const e = a.error ?? b.error; Alert.alert(e ? 'Could not save' : 'Saved', e ? errMsg(e) : undefined);
  }
  const row = (k: keyof typeof f, ph: string, kb: 'default' | 'decimal-pad' = 'default') => <TextInput style={input} placeholder={ph} keyboardType={kb} placeholderTextColor={t.muted} value={f[k]} onChangeText={(v) => setF({ ...f, [k]: v })} />;
  return <Screen><ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
    <H1>Restaurant profile</H1>{row('name', 'Name')}{row('cuisine', 'Cuisine')}{row('fee', 'Delivery fee (₹)', 'decimal-pad')}{row('prep', 'Prep time (min)', 'decimal-pad')}{row('min', 'Minimum order (₹)', 'decimal-pad')}
    <H1>Payout details</H1><Muted style={{ marginBottom: 6 }}>Private to you</Muted>
    {(['upi', 'holder', 'acc', 'ifsc', 'bank'] as const).map((k) => <TextInput key={k} style={input} placeholder={{ upi: 'UPI ID', holder: 'Account holder', acc: 'Account number', ifsc: 'IFSC', bank: 'Bank name' }[k]} autoCapitalize={k === 'ifsc' ? 'characters' : 'none'} placeholderTextColor={t.muted} value={p[k]} onChangeText={(v) => setP({ ...p, [k]: v })} />)}
    <Button title="Save changes" onPress={save} loading={busy} />
    <Card onPress={() => router.push('/reviews')}><Text style={{ color: t.text, fontWeight: '600' }}>Customer reviews  ›</Text></Card>
    <Card onPress={() => router.push('/notifications')}><Text style={{ color: t.text, fontWeight: '600' }}>Notifications  ›</Text></Card>
    <Card onPress={() => Linking.openURL('mailto:support@example.com?subject=Just%20Eat%2018%20restaurant%20support')}><Text style={{ color: t.text, fontWeight: '600' }}>Help & Support  ›</Text></Card>
    <Button title="Sign out" variant="soft" onPress={() => supabase.auth.signOut()} />
  </ScrollView></Screen>;
}
