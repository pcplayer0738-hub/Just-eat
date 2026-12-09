import { useEffect, useState } from 'react';
import { Alert, FlatList, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { ACTIVE_ASSIGNMENT, Assignment, Button, Card, DELIVERY_LABEL, EmptyState, H1, Muted, Screen, distanceKm, errMsg, inr, useLiveQuery, useTheme } from '@justeat/shared';
import { supabase } from '../../lib/supabase';
import { useTrackLocation } from '../../lib/tracking';

type Req = Assignment & { orders: { total: number; restaurants: { name: string; address: string; lat: number; lng: number } } };
export default function Home() {
  const t = useTheme(); const router = useRouter(); const [online, setOnline] = useState(false); const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);
  useEffect(() => { supabase.from('delivery_partners').select('is_online').single().then(({ data }) => setOnline(!!data?.is_online)); }, []);
  useTrackLocation(online);
  useEffect(() => { if (online) Location.getCurrentPositionAsync({}).then((p) => setMe({ lat: p.coords.latitude, lng: p.coords.longitude })).catch(() => {}); }, [online]);
  async function toggle(v: boolean) {
    if (v) { const p = await Location.requestForegroundPermissionsAsync(); if (!p.granted) return Alert.alert('Location needed', 'Allow location access to receive delivery requests.'); }
    const { data: u } = await supabase.auth.getUser(); const { error } = await supabase.from('delivery_partners').update({ is_online: v }).eq('id', u.user!.id);
    if (error) Alert.alert('Could not change status', errMsg(error)); else setOnline(v);
  }
  // RLS only returns open requests while the partner is online + approved, so offline partners see nothing
  const { data, refresh } = useLiveQuery(supabase, async () => {
    const [mine, open] = await Promise.all([
      supabase.from('delivery_assignments').select('*, orders(total, restaurants(name, address, lat, lng))').in('status', ACTIVE_ASSIGNMENT),
      supabase.from('delivery_assignments').select('*, orders(total, restaurants(name, address, lat, lng))').is('partner_id', null).eq('status', 'requested').order('requested_at'),
    ]);
    return { active: (mine.data ?? []) as unknown as Req[], open: (open.data ?? []) as unknown as Req[] };
  }, [{ table: 'delivery_assignments' }], [online]);
  async function act(fn: 'accept_delivery' | 'reject_delivery', id: string) {
    const { error } = await supabase.rpc(fn, { p_assignment_id: id });
    if (error) Alert.alert('Not possible', errMsg(error)); else if (fn === 'accept_delivery') router.push(`/delivery/${id}`); refresh();
  }
  return <Screen><FlatList contentContainerStyle={{ padding: 16 }} data={online ? data?.open ?? [] : []} keyExtractor={(a) => a.id}
    ListHeaderComponent={<View>
      <H1>Deliveries</H1>
      <Card><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><View><Text style={{ color: t.text, fontWeight: '800', fontSize: 17 }}>{online ? '🟢 You are online' : '⚫ You are offline'}</Text><Muted>{online ? 'New requests appear instantly' : 'Go online to receive requests'}</Muted></View><Switch value={online} onValueChange={toggle} trackColor={{ true: t.primary }} /></View></Card>
      {(data?.active ?? []).map((a) => <Card key={a.id} onPress={() => router.push(`/delivery/${a.id}`)} style={{ borderWidth: 2, borderColor: t.primary }}><Text style={{ color: t.text, fontWeight: '800' }}>Active · {a.orders.restaurants.name}</Text><Muted>{DELIVERY_LABEL[a.status]} · tap to continue</Muted></Card>)}
      {online && <Text style={{ color: t.text, fontWeight: '700', marginVertical: 8 }}>New requests</Text>}
    </View>}
    ListEmptyComponent={online ? <EmptyState icon="🛵" title="No requests right now" hint="Stay online. Orders ready for pickup show up here." /> : <EmptyState icon="😴" title="You're offline" />}
    renderItem={({ item: a }) => { const r = a.orders.restaurants; return <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: t.text, fontWeight: '800' }}>{r.name}</Text><Text style={{ color: t.success, fontWeight: '800' }}>Earn {inr(a.partner_earning)}</Text></View>
      <Muted>{r.address}</Muted><Muted>{me ? `${distanceKm(me, r).toFixed(1)} km to pickup · ` : ''}{a.distance_km} km delivery trip</Muted>
      <View style={{ flexDirection: 'row', gap: 8 }}><View style={{ flex: 1 }}><Button title="Accept" onPress={() => act('accept_delivery', a.id)} /></View><View style={{ flex: 1 }}><Button title="Reject" variant="soft" onPress={() => act('reject_delivery', a.id)} /></View></View></Card>; }} /></Screen>;
}
