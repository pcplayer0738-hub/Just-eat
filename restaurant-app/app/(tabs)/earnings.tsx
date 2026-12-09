import { FlatList, Text, View } from 'react-native';
import { Card, EmptyState, H1, Muted, Screen, inr, useLiveQuery, useTheme } from '@justeat/shared';
import { supabase } from '../../lib/supabase';
import { useRestaurant } from '../../lib/useRestaurant';

type Row = { day: string; orders: number; revenue: number };
export default function Earnings() {
  const t = useTheme(); const r = useRestaurant();
  const { data } = useLiveQuery(supabase, async () => ((await supabase.from('v_restaurant_daily_earnings').select('*').eq('restaurant_id', r.id).order('day', { ascending: false }).limit(30)).data ?? []) as Row[], [{ table: 'orders', filter: `restaurant_id=eq.${r.id}` }]);
  const total = (data ?? []).reduce((a, d) => a + Number(d.revenue), 0);
  return <Screen><FlatList contentContainerStyle={{ padding: 16 }} data={data ?? []} keyExtractor={(d) => d.day}
    ListHeaderComponent={<View><H1>Earnings</H1><Card><Muted>Last 30 days (food revenue)</Muted><Text style={{ color: t.text, fontSize: 30, fontWeight: '800' }}>{inr(total)}</Text></Card></View>}
    ListEmptyComponent={<EmptyState icon="💰" title="No earnings yet" hint="Delivered orders appear here." />}
    renderItem={({ item: d }) => <Card><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: t.text, fontWeight: '700' }}>{new Date(d.day).toDateString()}</Text><Text style={{ color: t.text, fontWeight: '800' }}>{inr(d.revenue)}</Text></View><Muted>{d.orders} orders</Muted></Card>} /></Screen>;
}
