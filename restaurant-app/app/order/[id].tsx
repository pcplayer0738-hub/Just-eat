import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Card, ErrorState, H1, Muted, ORDER_LABEL, Order, RESTAURANT_NEXT, Screen, SkeletonList, inr, useLiveQuery, useTheme } from '@justeat/shared';
import { supabase } from '../../lib/supabase';
import { reject, setStatus } from '../../lib/orderActions';

export default function OrderDetails() {
  const { id } = useLocalSearchParams<{ id: string }>(); const t = useTheme(); const router = useRouter();
  const { data: o, error, loading, refresh } = useLiveQuery(supabase, async () => {
    const { data, error } = await supabase.from('orders').select('*, order_items(name, price, quantity), payments(method, status)').eq('id', id).single(); if (error) throw error; return data as unknown as Order;
  }, [{ table: 'orders', filter: `id=eq.${id}` }, { table: 'payments', filter: `order_id=eq.${id}` }], [id]);
  if (loading) return <Screen><View style={{ padding: 16 }}><SkeletonList /></View></Screen>;
  if (error || !o) return <Screen><ErrorState message={error ?? 'Not found'} onRetry={refresh} /></Screen>;
  const next = RESTAURANT_NEXT[o.status]; const pay = Array.isArray(o.payments) ? o.payments[0] : o.payments;
  return <Screen><ScrollView contentContainerStyle={{ padding: 16 }}>
    <Pressable onPress={() => router.back()}><Text style={{ color: t.primary, fontWeight: '700' }}>‹ Back</Text></Pressable>
    <H1>Order #{o.id.slice(0, 4).toUpperCase()}</H1><Text style={{ color: t.primary, fontWeight: '800' }}>{ORDER_LABEL[o.status]}</Text>
    <Card style={{ marginTop: 12 }}>{(o.order_items ?? []).map((i) => <View key={i.name} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Muted>{i.quantity}× {i.name}</Muted><Text style={{ color: t.text }}>{inr(i.price * i.quantity)}</Text></View>)}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}><Text style={{ color: t.text, fontWeight: '800' }}>Food total</Text><Text style={{ color: t.text, fontWeight: '800' }}>{inr(o.subtotal)}</Text></View></Card>
    <Card><Muted>Payment: {pay?.method === 'cod' ? 'Cash on delivery' : 'Online'} · {pay?.status}</Muted>{o.notes ? <Muted>Note: {o.notes}</Muted> : null}</Card>
    {o.status === 'placed' && <><Button title="Accept order" onPress={() => setStatus(o.id, 'accepted')} /><Button title="Reject order" variant="danger" onPress={() => reject(o.id)} /></>}
    {next && <Button title={next.label} onPress={() => setStatus(o.id, next.to)} />}
  </ScrollView></Screen>;
}
