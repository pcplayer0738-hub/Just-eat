import { Linking, ScrollView, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Card, H1, Screen, useTheme } from '@justeat/shared';
import { supabase } from '../../lib/supabase';
import { PartnerSetup } from '../../components/PartnerSetup';

export default function Profile() {
  const t = useTheme(); const router = useRouter();
  return <Screen><ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
    <H1>Profile</H1><PartnerSetup />
    <Card onPress={() => router.push('/notifications')}><Text style={{ color: t.text, fontWeight: '600' }}>Notifications  ›</Text></Card>
    <Card onPress={() => Linking.openURL('mailto:support@example.com?subject=Just%20Eat%2018%20delivery%20support')}><Text style={{ color: t.text, fontWeight: '600' }}>Help & Support  ›</Text></Card>
    <Button title="Sign out" variant="soft" onPress={() => supabase.auth.signOut()} />
  </ScrollView></Screen>;
}
