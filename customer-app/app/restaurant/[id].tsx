import { useState } from 'react';
import { Alert, FlatList, Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Badge, Button, Card, EmptyState, ErrorState, FoodItem, Muted, Restaurant, Screen, SkeletonList, errMsg, inr, useLiveQuery, useTheme } from '@justeat/shared';
import { supabase } from '../../lib/supabase';
import { changeCartQty } from '../../lib/cart';

export default function RestaurantPage() {
  const { id } = useLocalSearchParams<{ id: string }>(); const t = useTheme(); const router = useRouter();
  const [fav, setFav] = useState<boolean | null>(null);
  const { data, error, loading, refresh } = useLiveQuery(supabase, async () => {
    const [r, m, c, f] = await Promise.all([
      supabase.from('restaurants').select('*').eq('id', id).single(),
      supabase.from('food_items').select('*').eq('restaurant_id', id).order('name'),
      supabase.from('carts').select('restaurant_id, cart_items(food_item_id, quantity)').maybeSingle(),
      supabase.from('favorites').select('restaurant_id').eq('restaurant_id', id).maybeSingle(),
    ]);
    if (r.error) throw r.error; setFav(!!f.data);
    const qty: Record<string, number> = {}; if (c.data?.restaurant_id === id) (c.data.cart_items as any[]).forEach((x) => (qty[x.food_item_id] = x.quantity));
    return { r: r.data as Restaurant, items: (m.data ?? []) as FoodItem[], qty };
  }, [{ table: 'cart_items' }, { table: 'food_items', filter: `restaurant_id=eq.${id}` }, { table: 'restaurants', filter: `id=eq.${id}` }], [id]);
  const change = async (fid: string, d: number) => { try { await changeCartQty(id!, fid, d); refresh(); } catch (e) { Alert.alert('Could not update cart', errMsg(e)); } };
  async function toggleFav() {
    const { data: u } = await supabase.auth.getUser();
    if (fav) await supabase.from('favorites').delete().eq('restaurant_id', id); else await supabase.from('favorites').insert({ customer_id: u.user!.id, restaurant_id: id });
    setFav(!fav);
  }
  const count = Object.values(data?.qty ?? {}).reduce((a, b) => a + b, 0);
  const total = (data?.items ?? []).reduce((a, i) => a + i.price * (data?.qty[i.id] ?? 0), 0);
  return <Screen>
    <FlatList contentContainerStyle={{ padding: 16, paddingBottom: 100 }} data={loading ? [] : data?.items ?? []} keyExtractor={(i) => i.id}
      ListHeaderComponent={<View>
        <Pressable onPress={() => router.back()}><Text style={{ color: t.primary, fontWeight: '700' }}>‹ Back</Text></Pressable>
        {loading && <SkeletonList n={4} />}{error && <ErrorState message={error} onRetry={refresh} />}
        {data && <View style={{ marginVertical: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: t.text, fontSize: 26, fontWeight: '800', flex: 1 }}>{data.r.name}</Text><Pressable onPress={toggleFav}><Text style={{ fontSize: 28 }}>{fav ? '❤️' : '🤍'}</Text></Pressable></View>
          <Muted>{data.r.cuisine} · ⭐ {data.r.rating_count ? data.r.rating_avg : 'New'} · {data.r.prep_time_min} min</Muted>
          {!data.r.is_open && <View style={{ marginTop: 8 }}><Badge text="Closed right now" tone="danger" /></View>}</View>}
      </View>}
      ListEmptyComponent={!loading && !error ? <EmptyState icon="🍽️" title="No dishes yet" /> : null}
      renderItem={({ item }) => { const q = data?.qty[item.id] ?? 0; return (
        <Card style={{ opacity: item.is_available ? 1 : 0.5 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}><Text style={{ color: t.text, fontWeight: '700' }}>{item.is_veg ? '🟢' : '🔴'} {item.name}</Text><Muted>{item.description}</Muted><Text style={{ color: t.primary, fontWeight: '700', marginTop: 4 }}>{inr(item.price)}</Text></View>
          {!item.is_available ? <Badge text="Sold out" tone="danger" /> : q ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Pressable onPress={() => change(item.id, -1)}><Text style={{ fontSize: 26, color: t.primary }}>−</Text></Pressable><Text style={{ color: t.text, fontWeight: '700' }}>{q}</Text><Pressable onPress={() => change(item.id, 1)}><Text style={{ fontSize: 26, color: t.primary }}>+</Text></Pressable></View>
            : <Button title="Add" variant="soft" onPress={() => change(item.id, 1)} />}
        </View></Card>); }} />
    {count > 0 && <View style={{ position: 'absolute', left: 16, right: 16, bottom: 24 }}><Button title={`View cart · ${count} items · ${inr(total)}`} onPress={() => router.push('/cart')} /></View>}
  </Screen>;
}
