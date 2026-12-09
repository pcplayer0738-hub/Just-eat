import { FlatList, Text, View } from 'react-native';
import { Card, EmptyState, H1, Muted, Screen, inr, useLiveQuery, useTheme } from '@justeat/shared';
import { supabase } from '../../lib/supabase';

type H = { id: string; delivered_at: string; partner_earning: number; distance_km: number; orders: { restaurants: { name: string } } };
export default function History() {
  const t = useTheme();
  const { data } = useLiveQuery(supabase, async () => ((await supabase.from('delivery_assignments').select('id, delivered_at, partner_earning, distance_km, orders(restaurants(name))').eq('status', 'delivered').order('delivered_at', { ascending: false }).limit(100)).data ?? []) as unknown as H[], [{ table: 'delivery_assignments' }]);
  return <Screen><FlatList contentContainerStyle={{ padding: 16 }} data={data ?? []} keyExtractor={(h) => h.id} ListHeaderComponent={<H1>Delivery history</H1>}
    ListEmptyComponent={<EmptyState icon="📦" title="No deliveries yet" />}
    renderItem={({ item: h }) => <Card><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: t.text, fontWeight: '700' }}>{h.orders.restaurants.name}</Text><Text style={{ color: t.success, fontWeight: '800' }}>+{inr(h.partner_earning)}</Text></View><Muted>{new Date(h.delivered_at).toLocaleString()} · {h.distance_km} km</Muted></Card>} /></Screen>;
}
