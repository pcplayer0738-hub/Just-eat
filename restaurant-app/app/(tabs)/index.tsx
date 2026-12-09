import { ScrollView, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, H1, Muted, Order, Screen, inr, useLiveQuery, useTheme } from '@justeat/shared';
import { supabase } from '../../lib/supabase';
import { useRestaurant } from '../../lib/useRestaurant';

export default function Dashboard() {
  const t = useTheme(); const r = useRestaurant(); const router = useRouter();
  const { data } = useLiveQuery(supabase, async () => {
    const since = new Date(); since.setHours(0, 0, 0, 0);
    const { data } = await supabase.from('orders').select('id, status, subtotal, placed_at').eq('restaurant_id', r.id).gte('placed_at', since.toISOString());
    return (data ?? []) as Pick<Order, 'id' | 'status' | 'subtotal' | 'placed_at'>[];
  }, [{ table: 'orders', filter: `restaurant_id=eq.${r.id}` }]);
  const today = data ?? []; const done = today.filter((o) => o.status === 'delivered');
  const stat = (label: string, v: string | number, onPress?: () => void) => <Card style={{ flex: 1 }} onPress={onPress}><Muted>{label}</Muted><Text style={{ color: t.text, fontSize: 24, fontWeight: '800' }}>{v}</Text></Card>;
  return <Screen><ScrollView contentContainerStyle={{ padding: 16 }}>
    <H1>{r.name}</H1>
    <Card><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><View><Text style={{ color: t.text, fontWeight: '800', fontSize: 17 }}>{r.is_open ? '🟢 Open for orders' : '🔴 Closed'}</Text><Muted>Customers can only order while you are open</Muted></View>
      <Switch value={r.is_open} onValueChange={(v) => supabase.from('restaurants').update({ is_open: v }).eq('id', r.id).then(() => {})} trackColor={{ true: t.primary }} /></View></Card>
    <View style={{ flexDirection: 'row', gap: 12 }}>{stat('New orders', today.filter((o) => o.status === 'placed').length, () => router.push('/orders'))}{stat('In kitchen', today.filter((o) => ['accepted', 'preparing'].includes(o.status)).length)}</View>
    <View style={{ flexDirection: 'row', gap: 12 }}>{stat('Delivered today', done.length)}{stat('Revenue today', inr(done.reduce((a, o) => a + Number(o.subtotal), 0)))}</View>
  </ScrollView></Screen>;
}
