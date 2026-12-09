import { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Badge, Card, Category, EmptyState, ErrorState, Muted, Restaurant, Screen, SkeletonList, brand, inr, useLiveQuery, useTheme } from '@justeat/shared';
import { supabase } from '../../lib/supabase';

export default function Home() {
  const t = useTheme(); const router = useRouter(); const [q, setQ] = useState(''); const [cat, setCat] = useState<string | null>(null);
  const { data, error, loading, refresh } = useLiveQuery(supabase, async () => {
    const [r, c] = await Promise.all([
      supabase.from('restaurants').select('*').order('is_open', { ascending: false }).order('rating_avg', { ascending: false }),
      supabase.from('food_categories').select('*').is('restaurant_id', null).order('sort_order'),
    ]);
    if (r.error) throw r.error; return { restaurants: r.data as Restaurant[], categories: (c.data ?? []) as Category[] };
  }, [{ table: 'restaurants' }]);
  const list = useMemo(() => (data?.restaurants ?? []).filter((r) => (!q || (r.name + ' ' + (r.cuisine ?? '')).toLowerCase().includes(q.toLowerCase())) && (!cat || (r.cuisine ?? '').toLowerCase().includes(cat.toLowerCase()))), [data, q, cat]);
  return (
    <Screen>
      <FlatList contentContainerStyle={{ padding: 16 }} data={loading ? [] : list} keyExtractor={(r) => r.id} refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} />}
        ListHeaderComponent={<View>
          <Text style={{ color: t.muted }}>Good appetite 👋</Text>
          <Text style={{ color: t.text, fontSize: 28, fontWeight: '800' }}>What are you craving?</Text>
          <TextInput value={q} onChangeText={setQ} placeholder="Search restaurants or cuisines" placeholderTextColor={t.muted} style={{ backgroundColor: t.card, color: t.text, borderRadius: 22, padding: 14, marginVertical: 12, borderWidth: 1, borderColor: t.border }} />
          <View style={{ backgroundColor: brand.dark, borderRadius: 22, padding: 18, marginBottom: 14 }}><Text style={{ color: brand.accent, fontWeight: '700' }}>USE CODE JUST18</Text><Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>18% off your order</Text></View>
          <FlatList horizontal showsHorizontalScrollIndicator={false} data={data?.categories ?? []} keyExtractor={(c) => c.id} style={{ marginBottom: 8 }} renderItem={({ item }) => (
            <Pressable onPress={() => setCat(cat === item.name ? null : item.name)} style={{ alignItems: 'center', marginRight: 14 }}>
              <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: cat === item.name ? t.primary : t.card, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 28 }}>{item.icon}</Text></View>
              <Muted style={{ marginTop: 4 }}>{item.name}</Muted></Pressable>)} />
          <Text style={{ color: t.text, fontSize: 18, fontWeight: '700', marginVertical: 8 }}>Restaurants near you</Text>
          {loading && <SkeletonList />}{error && <ErrorState message={error} onRetry={refresh} />}
        </View>}
        ListEmptyComponent={!loading && !error ? <EmptyState icon="🏪" title="No restaurants found" hint="Try a different search or category." /> : null}
        renderItem={({ item }) => (
          <Card onPress={() => router.push(`/restaurant/${item.id}`)}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ width: 72, height: 72, borderRadius: 16, backgroundColor: t.soft, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 34 }}>🍽️</Text></View>
              <View style={{ flex: 1 }}><Text style={{ color: t.text, fontWeight: '700', fontSize: 17 }}>{item.name}</Text><Muted>{item.cuisine}</Muted>
                <Muted>⭐ {item.rating_count ? item.rating_avg : 'New'} · {item.prep_time_min} min · {inr(item.delivery_fee)} delivery</Muted></View>
              {!item.is_open && <Badge text="Closed" tone="danger" />}
            </View>
          </Card>)} />
    </Screen>
  );
}
