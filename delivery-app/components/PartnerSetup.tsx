import { useEffect, useState } from 'react';
import { Alert, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Button, H1, Muted, errMsg, isIfsc, isUpi, useTheme } from '@justeat/shared';
import { supabase } from '../lib/supabase';

const DOCS = [['id_proof', 'ID proof'], ['driving_license', 'Driving licence'], ['vehicle_rc', 'Vehicle RC'], ['photo', 'Your photo']] as const;
/** Vehicle details, payout details (UPI / bank) and verification documents. Used by onboarding and Profile. */
export function PartnerSetup({ onSaved }: { onSaved?: () => void }) {
  const t = useTheme(); const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ vehicle_type: '', vehicle_number: '', upi: '', holder: '', acc: '', ifsc: '', bank: '' }); const [docs, setDocs] = useState<Record<string, string>>({});
  useEffect(() => {
    supabase.from('delivery_partners').select('vehicle_type, vehicle_number').maybeSingle().then(({ data }) => data && setF((p) => ({ ...p, vehicle_type: data.vehicle_type ?? '', vehicle_number: data.vehicle_number ?? '' })));
    supabase.from('payout_accounts').select('*').maybeSingle().then(({ data }) => data && setF((p) => ({ ...p, upi: data.upi_id ?? '', holder: data.account_holder ?? '', acc: data.account_number ?? '', ifsc: data.ifsc ?? '', bank: data.bank_name ?? '' })));
    supabase.from('partner_documents').select('doc_type, status').then(({ data }) => setDocs(Object.fromEntries((data ?? []).map((d) => [d.doc_type, d.status]))));
  }, []);
  const input = { backgroundColor: t.card, color: t.text, borderRadius: 14, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: t.border } as const;
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  async function save() {
    try {
      if (f.vehicle_type.trim().length < 2 || f.vehicle_number.trim().length < 4) throw new Error('Enter your vehicle type and number');
      if (!f.upi && !f.acc) throw new Error('Add a UPI ID or a bank account to get paid');
      if (f.upi && !isUpi(f.upi)) throw new Error('UPI ID looks wrong (example: name@bank)');
      if (f.acc && (!/^\d{9,18}$/.test(f.acc) || !isIfsc(f.ifsc) || f.holder.trim().length < 2)) throw new Error('Check account holder, account number and IFSC');
      setBusy(true); const { data: u } = await supabase.auth.getUser(); const uid = u.user!.id;
      const a = await supabase.from('delivery_partners').update({ vehicle_type: f.vehicle_type.trim(), vehicle_number: f.vehicle_number.trim().toUpperCase() }).eq('id', uid);
      const b = await supabase.from('payout_accounts').upsert({ user_id: uid, upi_id: f.upi.trim() || null, account_holder: f.holder.trim() || null, account_number: f.acc.trim() || null, ifsc: f.acc ? f.ifsc.trim().toUpperCase() : null, bank_name: f.bank.trim() || null });
      if (a.error || b.error) throw (a.error ?? b.error); Alert.alert('Saved'); onSaved?.();
    } catch (e) { Alert.alert('Could not save', errMsg(e)); } finally { setBusy(false); }
  }
  async function upload(type: string) {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 }); if (res.canceled) return; setBusy(true);
    try {
      const { data: u } = await supabase.auth.getUser(); const path = `${u.user!.id}/${type}-${Date.now()}.jpg`;
      const buf = await (await fetch(res.assets[0].uri)).arrayBuffer();
      const up = await supabase.storage.from('partner-documents').upload(path, buf, { contentType: 'image/jpeg' }); if (up.error) throw up.error;
      await supabase.from('partner_documents').delete().eq('doc_type', type);
      const { error } = await supabase.from('partner_documents').insert({ partner_id: u.user!.id, doc_type: type, file_path: path }); if (error) throw error;
      setDocs((d) => ({ ...d, [type]: 'pending' }));
    } catch (e) { Alert.alert('Upload failed', errMsg(e)); } finally { setBusy(false); }
  }
  return <View>
    <H1>Vehicle</H1><TextInput style={input} placeholder="Vehicle type (Bike, Scooter, Cycle)" placeholderTextColor={t.muted} value={f.vehicle_type} onChangeText={set('vehicle_type')} />
    <TextInput style={input} placeholder="Vehicle number" autoCapitalize="characters" placeholderTextColor={t.muted} value={f.vehicle_number} onChangeText={set('vehicle_number')} />
    <H1>Payout details</H1><Muted style={{ marginBottom: 6 }}>Private to you</Muted>
    <TextInput style={input} placeholder="UPI ID (name@bank)" autoCapitalize="none" placeholderTextColor={t.muted} value={f.upi} onChangeText={set('upi')} />
    <TextInput style={input} placeholder="Account holder name" placeholderTextColor={t.muted} value={f.holder} onChangeText={set('holder')} />
    <TextInput style={input} placeholder="Bank account number" keyboardType="number-pad" placeholderTextColor={t.muted} value={f.acc} onChangeText={set('acc')} />
    <TextInput style={input} placeholder="IFSC" autoCapitalize="characters" placeholderTextColor={t.muted} value={f.ifsc} onChangeText={set('ifsc')} />
    <TextInput style={input} placeholder="Bank name" placeholderTextColor={t.muted} value={f.bank} onChangeText={set('bank')} />
    <Button title="Save details" onPress={save} loading={busy} />
    <H1>Documents</H1>
    {DOCS.map(([k, label]) => <View key={k} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}><Text style={{ color: t.text }}>{docs[k] ? '✅' : '⬜'} {label}</Text><Button title={docs[k] ? 'Replace' : 'Upload'} variant="soft" onPress={() => upload(k)} /></View>)}
  </View>;
}
