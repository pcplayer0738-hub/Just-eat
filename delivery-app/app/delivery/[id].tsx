import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MapView, { Marker } from 'react-native-maps';
import { Button, Card, DELIVERY_LABEL, DELIVERY_NEXT, ErrorState, H1, Muted, Screen, SkeletonList, errMsg, inr, useLiveQuery, useTheme } from '@justeat/shared';
import { supabase } from '../../lib/supabase';
import { mapsLink } from '../../lib/tracking';

type D = { assignment_id: string; status: keyof typeof DELIVERY_LABEL; order_id: string; payment_total: number; payment_method: 'cod' | 'online'; earning: number; distance_km: number;
  restaurant: { name: string; address: string; lat: number; lng: number }; drop: { lat: number; lng: number; address: { line1: string; line2?: string; city: string; label: string } | null }; customer: { name: string | null; phone: string | null } | null };

export default function DeliveryPage() {
  const { id } = useLocalSearchParams<{ id: string }>(); const t = useTheme(); const router = useRouter();
  const { data: d, error, loading, refresh } = useLiveQuery(supabase, async () => { const { data, error } = await supabase.rpc('get_assignment_details', { p_assignment_id: id }); if (error) throw error; return data as D; }, [{ table: 'delivery_assignments', filter: `id=eq.${id}` }], [id]);
  if (loading) return <Screen><View style={{ padding: 16 }}><SkeletonList n={3} /></View></Screen>;
  if (error || !d) return <Screen><ErrorState message={error ?? 'Not found'} onRetry={refresh} /></Screen>;
  const next = DELIVERY_NEXT[d.status]; const toDrop = ['picked_up', 'out_for_delivery'].includes(d.status); const dest = toDrop ? d.drop : d.restaurant;
  async function advance() {
    if (!next) return;
    const go = async () => { const { error } = await supabase.rpc('update_delivery_status', { p_assignment_id: id, p_status: next.to }); if (error) Alert.alert('Could not update', errMsg(error)); else if (next.to === 'delivered') router.replace('/(tabs)'); };
    if (next.to === 'delivered' && d!.payment_method === 'cod') Alert.alert('Collect cash', `Collect ${inr(d!.payment_total)} from the customer before confirming.`, [{ text: 'Not yet', style: 'cancel' }, { text: 'Cash collected', onPress: go }]);
    else go();
  }
  return <Screen><ScrollView contentContainerStyle={{ padding: 16 }}>
    <Pressable onPress={() => router.back()}><Text style={{ color: t.primary, fontWeight: '700' }}>‹ Back</Text></Pressable>
    <H1>{DELIVERY_LABEL[d.status]}</H1><Muted>Earn {inr(d.earning)} · {d.distance_km} km</Muted>
    <View style={{ height: 220, borderRadius: 18, overflow: 'hidden', marginVertical: 12 }}><MapView style={{ flex: 1 }} showsUserLocation initialRegion={{ latitude: dest.lat, longitude: dest.lng, latitudeDelta: 0.05, longitudeDelta: 0.05 }}>
      <Marker coordinate={{ latitude: d.restaurant.lat, longitude: d.restaurant.lng }} title={d.restaurant.name} pinColor="orange" /><Marker coordinate={{ latitude: d.drop.lat, longitude: d.drop.lng }} title="Customer" pinColor="green" /></MapView></View>
    <Card><Muted>Pickup</Muted><Text style={{ color: t.text, fontWeight: '800' }}>{d.restaurant.name}</Text><Muted>{d.restaurant.address}</Muted></Card>
    <Card><Muted>Drop-off</Muted>{d.drop.address ? <><Text style={{ color: t.text, fontWeight: '800' }}>{d.customer?.name} · {d.drop.address.label}</Text><Muted>{d.drop.address.line1}, {d.drop.address.city}</Muted></> : <Muted>Shown after you accept</Muted>}
      {d.customer?.phone ? <Button title="Call customer" variant="soft" onPress={() => Linking.openURL(`tel:${d.customer!.phone}`)} /> : null}</Card>
    <Card><Muted>Payment</Muted><Text style={{ color: t.text, fontWeight: '800' }}>{d.payment_method === 'cod' ? `Collect ${inr(d.payment_total)} in cash` : 'Paid online. Nothing to collect'}</Text></Card>
    <Button title={toDrop ? '🧭 Navigate to customer' : '🧭 Navigate to restaurant'} variant="soft" onPress={() => Linking.openURL(mapsLink(dest.lat, dest.lng))} />
    {next && <Button title={next.label} onPress={advance} />}
  </ScrollView></Screen>;
}
