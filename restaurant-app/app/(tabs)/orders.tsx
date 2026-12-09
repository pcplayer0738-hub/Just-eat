import { useState } from 'react';
import { Alert, FlatList, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Badge, Button, Card, EmptyState, ErrorState, H1, Muted, ORDER_LABEL, Order, RESTAURANT_NEXT, Screen, SkeletonList, errMsg, inr, timeAgo, useLiveQuery, useTheme } from '@justeat/shared';
import { supabase } from '../../lib/supabase';
import { useRestaurant } from '../../lib/useRestaurant';
import { reject, setStatus } from '../../lib/orderActions';

export default function Orders() {
  const t = useTheme(); const r = useRestaurant(); const router = useRouter(); const [tab, setTab] = useState<'active' | 'history'>('active');
  const { data, error, loading, refresh } = useLiveQuery(supabase, async () => {
    const { data, error } = await supabase.from('orders').select('*, order_items(name, quantity)').eq('restaurant_id', r.id).order('placed_at', { ascending: false }).limit(100);
    if (error) throw error; return data as unknown as Order[];
  }, [{ table: 'orders', filter: `restaurant_id=eq.${r.id}` }]); // realtime: new orders appear instantly
  const closed = ['delivered', 'rejected', 'cancelled']; const list = (data ?? []).filter((o) => (tab === 'history') === closed.includes(o.status));
  return <Screen><FlatList contentContainerStyle={{ padding: 16 }} data={list} keyExtractor={(o) => o.id}
    ListHeaderComponent={<View><H1>Orders</H1><View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>{(['active', 'history'] as const).map((k) => <Pressable key={k} onPress={() => setTab(k)} style={{ paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, backgroundColor: tab === k ? t.primary : t.card }}><Text style={{ color: tab === k ? '#fff' : t.text, fontWeight: '700', textTransform: 'capitalize' }}>{k}</Text></Pressable>)}</View></View>}
    ListEmptyComponent={loading ? <SkeletonList /> : error ? <ErrorState message={error} onRetry={refresh} /> : <EmptyState icon="🧾" title={tab === 'active' ? 'No active orders' : 'No past orders'} hint="New orders show up here instantly." />}
    renderItem={({ item: o }) => { const next = RESTAURANT_NEXT[o.status]; return (
      <Card onPress={() => router.push(`/order/${o.id}`)}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: t.text, fontWeight: '800' }}>#{o.id.slice(0, 4).toUpperCase()} · {inr(o.subtotal)}</Text><Badge text={ORDER_LABEL[o.status]} /></View>
        <Muted>{(o.order_items ?? []).map((i) => `${i.quantity}× ${i.name}`).join(', ')}</Muted><Muted>{timeAgo(o.placed_at)}</Muted>
        {o.status === 'placed' && <View style={{ flexDirection: 'row', gap: 8 }}><View style={{ flex: 1 }}><Button title="Accept" onPress={() => setStatus(o.id, 'accepted')} /></View><View style={{ flex: 1 }}><Button title="Reject" variant="danger" onPress={() => reject(o.id)} /></View></View>}
        {next && <Button title={next.label} onPress={() => setStatus(o.id, next.to)} />}
      </Card>); }} /></Screen>;
}
