import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Button, H1, Muted, Screen, brand, errMsg, isEmail, isPhone, useTheme } from '@justeat/shared';
import { supabase } from '../../lib/supabase';

export default function Login() {
  const t = useTheme(); const [signup, setSignup] = useState(false); const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ name: '', phone: '', email: '', password: '' }); const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const input = { backgroundColor: t.card, color: t.text, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: t.border } as const;
  async function submit() {
    setBusy(true);
    try {
      if (!isEmail(f.email)) throw new Error('Enter a valid email');
      if (signup) {
        if (f.name.trim().length < 2) throw new Error('Enter the owner name');
        if (!isPhone(f.phone)) throw new Error('Enter a valid phone number');
        if (f.password.length < 8) throw new Error('Password must be at least 8 characters');
        const { data, error } = await supabase.auth.signUp({ email: f.email.trim(), password: f.password, options: { data: { role: 'restaurant_owner', full_name: f.name.trim(), phone: f.phone.trim() } } });
        if (error) throw error; if (!data.session) Alert.alert('Check your email', 'Confirm your email, then sign in to register your restaurant.');
      } else { const { error } = await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.password }); if (error) throw error; }
    } catch (e) { Alert.alert('Oops', errMsg(e)); } finally { setBusy(false); }
  }
  return <Screen><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView contentContainerStyle={{ padding: 24 }} keyboardShouldPersistTaps="handled">
    <View style={{ backgroundColor: brand.dark, borderRadius: 24, padding: 24, marginBottom: 20 }}><Text style={{ fontSize: 40 }}>🏪🔥</Text><Text style={{ color: '#fff', fontSize: 26, fontWeight: '800' }}>{brand.name}</Text><Text style={{ color: brand.accent }}>Restaurant partner app</Text></View>
    <H1>{signup ? 'Register your restaurant' : 'Partner sign in'}</H1>
    {signup && <><TextInput style={input} placeholder="Owner name" placeholderTextColor={t.muted} value={f.name} onChangeText={set('name')} /><TextInput style={input} placeholder="Phone" keyboardType="phone-pad" placeholderTextColor={t.muted} value={f.phone} onChangeText={set('phone')} /></>}
    <TextInput style={input} placeholder="Email" autoCapitalize="none" keyboardType="email-address" placeholderTextColor={t.muted} value={f.email} onChangeText={set('email')} />
    <TextInput style={input} placeholder="Password" secureTextEntry placeholderTextColor={t.muted} value={f.password} onChangeText={set('password')} />
    <Button title={signup ? 'Create account' : 'Sign in'} onPress={submit} loading={busy} />
    <Pressable onPress={() => setSignup(!signup)}><Muted style={{ textAlign: 'center', marginTop: 12 }}>{signup ? 'Already registered? Sign in' : 'New restaurant? Register'}</Muted></Pressable>
  </ScrollView></KeyboardAvoidingView></Screen>;
}
