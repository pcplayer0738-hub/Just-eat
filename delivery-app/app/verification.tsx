import { ScrollView, Text } from 'react-native';
import { Button, Muted, Screen, useTheme } from '@justeat/shared';
import { supabase } from '../lib/supabase';
import { PartnerSetup } from '../components/PartnerSetup';

export default function Verification() {
  const t = useTheme();
  return <Screen><ScrollView contentContainerStyle={{ padding: 20 }}>
    <Text style={{ fontSize: 50, textAlign: 'center' }}>⏳</Text>
    <Text style={{ color: t.text, fontSize: 22, fontWeight: '800', textAlign: 'center' }}>Complete your profile</Text>
    <Muted style={{ textAlign: 'center', marginBottom: 12 }}>Add your vehicle, payout details and documents. You can start taking deliveries once we approve you. This screen updates automatically.</Muted>
    <PartnerSetup /><Button title="Sign out" variant="soft" onPress={() => supabase.auth.signOut()} />
  </ScrollView></Screen>;
}
