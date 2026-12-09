import { FlatList, Text, View } from 'react-native';
import { Card, EmptyState, H1, Muted, Screen, inr, useLiveQuery, useTheme } from '@justeat/shared';
import { supabase } from '../../lib/supabase';

type Row = { day: string; deliveries: number; earnings: number };
export default function Earnings() {
  const t = useTheme();
  const { data } = useLiveQuery(supabase, async () => ((await supabase.from('v_partner_daily_earnings').select('*').order('day', { ascending: false })).data ?? []) as Row[], [{ table: 'delivery_assignments' }]);
  const today = new Date().toISOString().slice(0, 10); const total = (data ?? []).reduce((a, d) => a + Number(d.earnings), 0); const td = (data ?? []).find((d) => d.day === today);
  const box = (label: string, v: string) => <Card style={{ flex: 1 }}><Muted>{label}</Muted><Text style={{ color: t.text, fontSize: 24, fontWeight: '800' }}>{v}</Text></Card>;
  return <Screen><FlatList contentContainerStyle={{ padding: 16 }} data={data ?? []} keyExtractor={(d) => d.day}
    ListHeaderComponent={<View><H1>Earnings</H1><View style={{ flexDirection: 'row', gap: 12 }}>{box("Today's earnings", inr(td?.earnings ?? 0))}{box('Total earnings', inr(total))}</View></View>}
    ListEmptyComponent={<EmptyState icon="💰" title="No earnings yet" hint="Complete a delivery to start earning." />}
    renderItem={({ item: d }) => <Card><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: t.text, fontWeight: '700' }}>{new Date(d.day).toDateString()}</Text><Text style={{ color: t.text, fontWeight: '800' }}>{inr(d.earnings)}</Text></View><Muted>{d.deliveries} deliveries</Muted></Card>} /></Screen>;
}
