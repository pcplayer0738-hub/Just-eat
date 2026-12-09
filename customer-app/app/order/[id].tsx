import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MapView, { Marker } from 'react-native-maps';
import { Badge, Button, Card, ErrorState, H1, Muted, ORDER_LABEL, ORDER_TIMELINE, Order, Screen, SkeletonList, Tracking, errMsg, inr, useLiveQuery, useTheme } from '@justeat/shared';
import { supabase } from '../../lib/supabase';
import { providerFor } from '../../lib/payments';

export default function OrderPage() {
  const { id } = useLocalSearchParams<{ id: string }>(); const t = useTheme(); const router = useRouter();
  // Live: re-fetches whenever the order, its delivery assignment, its payment or the rider's position changes
  const { data, error, loading, refresh } = useLiveQuery(supabase, async () => {
    const [o, tr] = await Promise.all([
      supabase.from('orders').select('*, order_items(name, price, quantity), restaurants(name), payments(method, status)').eq('id', id).single(),
      supabase.rpc('get_order_tracking', { p_order_id: id }),
    ]);
    if (o.error) throw o.error; return { order: o.data as unknown as Order, tr: (tr.data ?? null) as Tracking | null };
  }, [{ table: 'orders', filter: `id=eq.${id}` }, { table: 'delivery_assignments', filter: `order_id=eq.${id}` }, { table: 'payments', filter: `order_id=eq.${id}` }, { table: 'delivery_partners' }], [id]);
  if (loading) return <Screen><View style={{ padding: 16 }}><SkeletonList n={4} /></View></Screen>;
  if (error || !data) return <Screen><ErrorState message={error ?? 'Order not found'} onRetry={refresh} /></Screen>;
  const { order: o, tr } = data; const idx = ORDER_TIMELINE.indexOf(o.status); const dead = o.status === 'rejected' || o.status === 'cancelled';
  const pay = Array.isArray(o.payments) ? o.payments[0] : o.payments;
  const live = tr && ['picked_up', 'out_for_delivery'].includes(tr.order_status);
  async function cancel() { const { error } = await supabase.rpc('update_order_status', { p_order_id: o.id, p_status: 'cancelled', p_reason: 'Cancelled by customer' }); if (error) Alert.alert('Cannot cancel', errMsg(error)); }
  async function payNow() { const r = await providerFor('online').pay(o.id); Alert.alert(r.status === 'failed' ? 'Online payments are not configured yet' : 'Payment started', r.status === 'failed' ? 'Ask the store to enable Razorpay (see README).' : 'We will confirm as soon as the bank responds.'); }
  return <Screen><ScrollView contentContainerStyle={{ padding: 16 }}>
    <Pressable onPress={() => router.back()}><Text style={{ color: t.primary, fontWeight: '700' }}>‹ Back</Text></Pressable>
    <H1>{o.restaurants?.name}</H1>
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Badge text={ORDER_LABEL[o.status]} tone={dead ? 'danger' : o.status === 'delivered' ? 'success' : 'primary'} />{tr?.eta_min && live ? <Muted>Arriving in about {tr.eta_min} min</Muted> : null}</View>
    {dead ? <Card><Text style={{ color: t.danger, fontWeight: '700' }}>{ORDER_LABEL[o.status]}</Text><Muted>{o.reject_reason}</Muted></Card> : <Card style={{ marginTop: 12 }}>
      {ORDER_TIMELINE.map((s, i) => <View key={s} style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 5 }}>
        <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: i <= idx ? t.primary : t.border, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>{i <= idx && <Text style={{ color: '#fff', fontSize: 12 }}>✓</Text>}</View>
        <Text style={{ color: i <= idx ? t.text : t.muted, fontWeight: i === idx ? '800' : '500' }}>{ORDER_LABEL[s]}</Text></View>)}</Card>}
    {tr && !dead && o.status !== 'delivered' && <View style={{ height: 220, borderRadius: 18, overflow: 'hidden', marginBottom: 12 }}>
      <MapView style={{ flex: 1 }} initialRegion={{ latitude: tr.drop.lat, longitude: tr.drop.lng, latitudeDelta: 0.05, longitudeDelta: 0.05 }}>
        <Marker coordinate={{ latitude: tr.restaurant.lat, longitude: tr.restaurant.lng }} title={tr.restaurant.name} pinColor="orange" />
        <Marker coordinate={{ latitude: tr.drop.lat, longitude: tr.drop.lng }} title="You" pinColor="green" />
        {tr.partner?.lat != null && tr.partner.lng != null && <Marker coordinate={{ latitude: tr.partner.lat, longitude: tr.partner.lng }} title={tr.partner.name ?? 'Your rider'} pinColor="red" />}
      </MapView></View>}
    {tr?.partner && o.status !== 'delivered' && <Card><Text style={{ color: t.text, fontWeight: '800' }}>🛵 {tr.partner.name ?? 'Your delivery partner'}</Text><Muted>{tr.partner.vehicle} {tr.partner.vehicle_number}</Muted>{tr.partner.phone ? <Button title="Call partner" variant="soft" onPress={() => Linking.openURL(`tel:${tr.partner!.phone}`)} /> : null}</Card>}
    <Card>{(o.order_items ?? []).map((i) => <View key={i.name} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Muted>{i.quantity}× {i.name}</Muted><Text style={{ color: t.text }}>{inr(i.price * i.quantity)}</Text></View>)}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}><Text style={{ color: t.text, fontWeight: '800' }}>Total</Text><Text style={{ color: t.text, fontWeight: '800' }}>{inr(o.total)}</Text></View>
      <Muted>{pay?.method === 'cod' ? 'Cash on delivery' : 'Online payment'} · {pay?.status}</Muted></Card>
    {pay?.method === 'online' && pay.status === 'pending' && !dead && <Button title="Pay now" onPress={payNow} />}
    {o.status === 'placed' && <Button title="Cancel order" variant="danger" onPress={cancel} />}
    {o.status === 'delivered' && <Button title="Rate this order" onPress={() => router.push(`/review/${o.id}`)} />}
  </ScrollView></Screen>;
}
