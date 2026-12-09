import { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Text, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Card, H1, Muted, Screen, errMsg, isPhone, useTheme } from '@justeat/shared';
import { supabase } from '../../lib/supabase';

export default function Profile() {
  const t = useTheme(); const router = useRouter();
  const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { supabase.from('users').select('full_name, phone').single().then(({ data }) => { setName(data?.full_name ?? ''); setPhone(data?.phone ?? ''); }); }, []);
  async function save() {
    if (name.trim().length < 2) return Alert.alert('Enter your name');
    if (phone && !isPhone(phone)) return Alert.alert('Enter a valid phone number');
    setBusy(true); const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from('users').update({ full_name: name.trim(), phone: phone.trim() || null }).eq('id', u.user!.id);
    setBusy(false); Alert.alert(error ? 'Could not save' : 'Saved', error ? errMsg(error) : undefined);
  }
  const link = (label: string, onPress: () => void) => <Pressable key={label} onPress={onPress}><Card><Text style={{ color: t.text, fontWeight: '600' }}>{label}  ›</Text></Card></Pressable>;
  const input = { backgroundColor: t.card, color: t.text, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: t.border } as const;
  return <Screen><ScrollView contentContainerStyle={{ padding: 16 }}>
    <H1>Profile</H1>
    <TextInput style={input} value={name} onChangeText={setName} placeholder="Full name" placeholderTextColor={t.muted} />
    <TextInput style={input} value={phone} onChangeText={setPhone} placeholder="Phone" keyboardType="phone-pad" placeholderTextColor={t.muted} />
    <Button title="Save changes" onPress={save} loading={busy} />
    <Muted style={{ marginVertical: 12 }}>Account</Muted>
    {link('Saved addresses', () => router.push('/addresses'))}
    {link('Notifications', () => router.push('/notifications'))}
    {link('Help & Support', () => Linking.openURL(`mailto:${process.env.EXPO_PUBLIC_SUPPORT_EMAIL ?? 'support@example.com'}?subject=Just%20Eat%2018%20support`))}
    <Button title="Sign out" variant="soft" onPress={() => supabase.auth.signOut()} />
  </ScrollView></Screen>;
}
