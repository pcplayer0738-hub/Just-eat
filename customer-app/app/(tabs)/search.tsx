import { useEffect, useState } from 'react';
import { FlatList, Text, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, EmptyState, FoodItem, Muted, Screen, SkeletonList, inr, useTheme } from '@justeat/shared';
import { supabase } from '../../lib/supabase';

type Hit = FoodItem & { restaurants: { name: string } | null };
export default function Search() {
  const t = useTheme(); const router = useRouter(); const [q, setQ] = useState(''); const [hits, setHits] = useState<Hit[]>([]); const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (q.trim().length < 2) { setHits([]); return; }
    setBusy(true);
    const id = setTimeout(async () => {
      const { data } = await supabase.from('food_items').select('*, restaurants(name)').ilike('name', `%${q.trim().replace(/[%_]/g, '')}%`).eq('is_available', true).limit(30);
      setHits((data ?? []) as Hit[]); setBusy(false);
    }, 300);
    return () => clearTimeout(id);
  }, [q]);
  return <Screen><FlatList contentContainerStyle={{ padding: 16 }} data={hits} keyExtractor={(h) => h.id}
    ListHeaderComponent={<TextInput autoFocus value={q} onChangeText={setQ} placeholder="Search dishes" placeholderTextColor={t.muted} style={{ backgroundColor: t.card, color: t.text, borderRadius: 22, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: t.border }} />}
    ListEmptyComponent={busy ? <SkeletonList n={3} /> : <EmptyState icon="🔎" title={q.length < 2 ? 'Search for a dish' : 'No dishes found'} />}
    renderItem={({ item }) => <Card onPress={() => router.push(`/restaurant/${item.restaurant_id}`)}><Text style={{ color: t.text, fontWeight: '700' }}>{item.is_veg ? '🟢' : '🔴'} {item.name}</Text><Muted>{item.restaurants?.name} · {inr(item.price)}</Muted></Card>} /></Screen>;
}
