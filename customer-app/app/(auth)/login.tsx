import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Button, H1, Muted, Screen, brand, errMsg, isEmail, isPhone, useTheme } from '@justeat/shared';
import { supabase } from '../../lib/supabase';

type Mode = 'signin' | 'signup' | 'otp';
export default function Login() {
  const t = useTheme();
  const [mode, setMode] = useState<Mode>('signin');
  const [f, setF] = useState({ name: '', phone: '', email: '', password: '', code: '' });
  const [sent, setSent] = useState(false); const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const input = { backgroundColor: t.card, color: t.text, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: t.border } as const;

  async function submit() {
    if (!isEmail(f.email)) return Alert.alert('Enter a valid email');
    setBusy(true);
    try {
      if (mode === 'otp') {
        if (!sent) { const { error } = await supabase.auth.signInWithOtp({ email: f.email.trim(), options: { data: { role: 'customer' } } }); if (error) throw error; setSent(true); }
        else { const { error } = await supabase.auth.verifyOtp({ email: f.email.trim(), token: f.code.trim(), type: 'email' }); if (error) throw error; }
      } else if (mode === 'signup') {
        if (f.name.trim().length < 2) throw new Error('Enter your name');
        if (!isPhone(f.phone)) throw new Error('Enter a valid phone number');
        if (f.password.length < 8) throw new Error('Password must be at least 8 characters');
        const { data, error } = await supabase.auth.signUp({ email: f.email.trim(), password: f.password, options: { data: { role: 'customer', full_name: f.name.trim(), phone: f.phone.trim() } } });
        if (error) throw error;
        if (!data.session) Alert.alert('Check your email', 'Confirm your email address, then sign in.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.password }); if (error) throw error;
      }
    } catch (e) { Alert.alert('Oops', errMsg(e)); } finally { setBusy(false); }
  }
  return (
    <Screen><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView contentContainerStyle={{ padding: 24 }} keyboardShouldPersistTaps="handled">
      <View style={{ backgroundColor: brand.dark, borderRadius: 24, padding: 24, marginBottom: 20 }}><Text style={{ fontSize: 40 }}>🔥🍔</Text><Text style={{ color: '#fff', fontSize: 28, fontWeight: '800' }}>{brand.name}</Text><Text style={{ color: brand.accent }}>Hot food, fast. Delivered to your door.</Text></View>
      <H1>{mode === 'signup' ? 'Create account' : mode === 'otp' ? 'Sign in with a code' : 'Welcome back'}</H1>
      {mode === 'signup' && <><TextInput style={input} placeholder="Full name" placeholderTextColor={t.muted} value={f.name} onChangeText={set('name')} /><TextInput style={input} placeholder="Phone" keyboardType="phone-pad" placeholderTextColor={t.muted} value={f.phone} onChangeText={set('phone')} /></>}
      <TextInput style={input} placeholder="Email" autoCapitalize="none" keyboardType="email-address" placeholderTextColor={t.muted} value={f.email} onChangeText={set('email')} />
      {mode !== 'otp' && <TextInput style={input} placeholder="Password" secureTextEntry placeholderTextColor={t.muted} value={f.password} onChangeText={set('password')} />}
      {mode === 'otp' && sent && <TextInput style={input} placeholder="6-digit code from your email" keyboardType="number-pad" placeholderTextColor={t.muted} value={f.code} onChangeText={set('code')} />}
      <Button title={mode === 'signup' ? 'Sign up' : mode === 'otp' ? (sent ? 'Verify code' : 'Email me a code') : 'Sign in'} onPress={submit} loading={busy} />
      <Pressable onPress={() => { setSent(false); setMode(mode === 'signup' ? 'signin' : 'signup'); }}><Muted style={{ textAlign: 'center', marginTop: 12 }}>{mode === 'signup' ? 'Already have an account? Sign in' : 'New here? Create an account'}</Muted></Pressable>
      <Pressable onPress={() => { setSent(false); setMode(mode === 'otp' ? 'signin' : 'otp'); }}><Muted style={{ textAlign: 'center', marginTop: 10 }}>{mode === 'otp' ? 'Use password instead' : 'Sign in with an email code'}</Muted></Pressable>
    </ScrollView></KeyboardAvoidingView></Screen>
  );
}
