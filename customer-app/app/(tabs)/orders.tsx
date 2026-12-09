import { FlatList, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Badge, Card, EmptyState, ErrorState, ORDER_LABEL, Order, H1, Muted, Screen, SkeletonList, inr, timeAgo, useLiveQuery, useTheme } from '@justeat/shared';
import { supabase } from '../../lib/supabase';

export default function Orders() {
  const t = useTheme(); const router = useRouter();
  const { data, error, loading, refresh } = useLiveQuery(supabase, async () => {
    const { data, error } = await supabase.from('orders').select('*, order_items(name, quantity), restaurants(name)').order('placed_at', { ascending: false });
    if (error) throw error; return data as unknown as Order[];
  }, [{ table: 'orders' }]);
  return <Screen><FlatList contentContainerStyle={{ padding: 16 }} data={data ?? []} keyExtractor={(o) => o.id} ListHeaderComponent={<H1>Your orders</H1>}
    ListEmptyComponent={loading ? <SkeletonList /> : error ? <ErrorState message={error} onRetry={refresh} /> : <EmptyState icon="🧾" title="No orders yet" hint="Your orders will show up here." />}
    renderItem={({ item: o }) => <Card onPress={() => router.push(`/order/${o.id}`)}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: t.text, fontWeight: '700' }}>{o.restaurants?.name}</Text><Badge text={ORDER_LABEL[o.status]} tone={o.status === 'delivered' ? 'success' : o.status === 'rejected' || o.status === 'cancelled' ? 'danger' : 'primary'} /></View>
      <Muted>{(o.order_items ?? []).map((i) => `${i.quantity}× ${i.name}`).join(', ')}</Muted><Muted>{inr(o.total)} · {timeAgo(o.placed_at)}</Muted></Card>} /></Screen>;
}
