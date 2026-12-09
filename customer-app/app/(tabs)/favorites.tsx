import { FlatList, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, EmptyState, H1, Muted, Restaurant, Screen, SkeletonList, useLiveQuery, useTheme } from '@justeat/shared';
import { supabase } from '../../lib/supabase';

export default function Favorites() {
  const t = useTheme(); const router = useRouter();
  const { data, loading } = useLiveQuery(supabase, async () => {
    const { data } = await supabase.from('favorites').select('restaurants(*)'); return (data ?? []).map((f: any) => f.restaurants as Restaurant).filter(Boolean);
  }, [{ table: 'favorites' }]);
  return <Screen><FlatList contentContainerStyle={{ padding: 16 }} data={data ?? []} keyExtractor={(r) => r.id} ListHeaderComponent={<H1>Saved restaurants</H1>}
    ListEmptyComponent={loading ? <SkeletonList n={3} /> : <EmptyState icon="❤️" title="Nothing saved yet" hint="Tap the heart on a restaurant to save it." />}
    renderItem={({ item }) => <Card onPress={() => router.push(`/restaurant/${item.id}`)}><Text style={{ color: t.text, fontWeight: '700', fontSize: 16 }}>{item.name}</Text><Muted>{item.cuisine}</Muted></Card>} /></Screen>;
}
